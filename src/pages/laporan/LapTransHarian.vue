<template>
  <VContainer>
    <VCard>
      <VCardTitle>Laporan Transaksi Harian</VCardTitle>
      <VCardText>
        <VRow class="mb-2">
          <VCol cols="12" md="3">
            <VTextField v-model="date" density="compact" hide-details label="Pilih Tanggal" type="date" />
          </VCol>
          <VCol cols="12" md="auto">
            <VBtn :loading="loading" color="primary" @click="fetchData">Buat</VBtn>
            <VBtn v-if="items.length > 0" :aria-expanded="filtersExpanded"
              :color="filtersExpanded ? 'primary' : 'secondary'" :variant="filtersExpanded ? 'flat' : 'outlined'"
              class="ml-2" @click="filtersExpanded = !filtersExpanded">
              Filter
            </VBtn>
            <VBtn :disabled="!items.length" class="ml-2" color="success" @click="exportToExcel">Export Excel</VBtn>
          </VCol>
        </VRow>
        <VRow v-if="items.length > 0" class="mb-4">
          <VCol cols="12">
            <div class="d-flex align-center justify-space-between ga-2 mb-2 flex-wrap">
              <span class="text-subtitle-1 font-weight-medium">Ringkasan Penjualan</span>
              <div class="d-flex align-center ga-2 flex-wrap">
                <VBtnGroup v-if="chartExpanded" density="compact" variant="outlined">
                  <VBtn :aria-pressed="chartView === 'user'" :color="chartView === 'user' ? 'primary' : undefined"
                    :variant="chartView === 'user' ? 'flat' : 'outlined'" size="small" @click="chartView = 'user'">
                    Per User
                  </VBtn>
                  <VBtn :aria-pressed="chartView === 'hour' && hourlyMetric === 'amount'" :color="chartView === 'hour' && hourlyMetric === 'amount' ? 'primary' : undefined
                    " :variant="chartView === 'hour' && hourlyMetric === 'amount' ? 'flat' : 'outlined'
                      " size="small" @click="chartView = 'hour'; hourlyMetric = 'amount'">
                    Omzet per Jam
                  </VBtn>
                  <VBtn :aria-pressed="chartView === 'hour' && hourlyMetric === 'count'" :color="chartView === 'hour' && hourlyMetric === 'count' ? 'primary' : undefined
                    " :variant="chartView === 'hour' && hourlyMetric === 'count' ? 'flat' : 'outlined'
                      " size="small" @click="chartView = 'hour'; hourlyMetric = 'count'">
                    Transaksi per Jam
                  </VBtn>
                </VBtnGroup>
                <VBtn :aria-expanded="chartExpanded" :color="chartExpanded ? 'primary' : 'secondary'"
                  :variant="chartExpanded ? 'flat' : 'outlined'" size="small" @click="chartExpanded = !chartExpanded">
                  Chart
                </VBtn>
              </div>
            </div>
            <template v-if="chartExpanded">
              <VRow v-if="chartView === 'user' && kasirs.length > 0">
                <VCol cols="12" md="5">
                  <div class="chart-wrapper">
                    <Doughnut :data="donutData" :options="donutOptions" />
                  </div>
                </VCol>
                <VCol cols="12" md="7">
                  <VTable density="compact">
                    <thead>
                      <tr>
                        <th class="text-left">User</th>
                        <th class="text-right">Total</th>
                        <th class="text-right">Porsi</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(kasir, index) in kasirSummary" :key="kasir.username">
                        <td>
                          <span :style="{
                            backgroundColor: colors.series[index % colors.series.length]
                          }" class="donut-dot"></span>
                          {{ kasir.username }}
                        </td>
                        <td class="text-right">{{ formatCurrency(kasir.amount) }}</td>
                        <td class="text-right">{{ kasir.percent.toFixed(1) }}%</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr>
                        <td class="font-weight-medium">Total</td>
                        <td class="font-weight-medium text-right">
                          {{ formatCurrency(totalAmount) }}
                        </td>
                        <td class="font-weight-medium text-right">100%</td>
                      </tr>
                    </tfoot>
                  </VTable>
                </VCol>
              </VRow>
              <div v-else-if="chartView === 'hour'" class="chart-wrapper bar-wrapper">
                <Bar :data="hourlyBarData" :options="hourlyBarOptions" />
              </div>
              <div v-else class="text-medium-emphasis py-8 text-center">
                Tidak ada data penjualan per user.
              </div>
            </template>
          </VCol>
        </VRow>
        <VRow class="mb-2">
          <VCol v-for="kasir in kasirs" :key="kasir.username" cols="12" md="4" sm="6">
            {{ kasir.username }} - {{ formatCurrency(kasir.amount) }}
            <VTooltip activator="parent" location="bottom">{{ kasir.remark }}</VTooltip>
          </VCol>
          <VCol class="font-bold" cols="12" md="4" sm="6">
            Total: {{ formatCurrency(totalAmount) }}
            <VTooltip activator="parent" location="bottom">
              {{ remarkTotalPaymentType(amountPaymentType) }}
            </VTooltip>
          </VCol>
        </VRow>
        <VRow v-if="items.length > 0 && filtersExpanded" class="mb-2">
          <VCol cols="12" md="4">
            <VSelect v-model="selectedUser" :items="userOptions" clearable density="compact" hide-details
              label="Filter user" />
          </VCol>
          <VCol cols="12" md="4">
            <VSelect v-model="selectedHour" :items="hourOptions" clearable density="compact" hide-details
              label="Filter jam" />
          </VCol>
          <VCol cols="12" md="auto">
            <VBtn :disabled="!selectedUser && (selectedHour === '' || selectedHour == null)" color="secondary"
              variant="text" @click="clearFilters">
              Hapus filter
            </VBtn>
          </VCol>
        </VRow>
        <VDataTable :headers="headers" :items="filteredItems" :items-per-page="10" :loading="loading">
          <template #item.createdAt="{ item }">
            {{ formatDate(item.raw.createdAt) }}
          </template>
          <template #item.total="{ item }">
            {{ formatCurrency(item.raw.total) }}
          </template>
          <template #item.actions="{ item }">
            <VBtn color="primary" size="small" variant="text" @click="showDetail(item)">Detail</VBtn>
          </template>
        </VDataTable>
        <DetailTransaksi :show="showDetailDialog" :transaction-data="selectedTransaction"
          @onHide="showDetailDialog = false" />
      </VCardText>
    </VCard>
  </VContainer>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { VDataTable } from 'vuetify/labs/VDataTable'
import { Doughnut, Bar } from 'vue-chartjs'
import { useAppStore } from '@/stores/appStore'
import DetailTransaksi from './DetailTransaksi.vue'
import { utils, writeFile } from 'xlsx'
import { VTooltip } from 'vuetify/lib/components/index.mjs'
import { formatRupiah, useChartTheme } from '@/composables/useChartTheme'
import { useRoute } from 'vue-router'

const appStore = useAppStore()
const route = useRoute()
const { axiosGet, snackbar } = appStore

const routeDate = route.query.date
const parsedRouteDate =
  typeof routeDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(routeDate)
    ? new Date(`${routeDate}T00:00:00`)
    : null
const isValidRouteDate =
  parsedRouteDate &&
  !Number.isNaN(parsedRouteDate.getTime()) &&
  parsedRouteDate.getFullYear() === Number(routeDate.slice(0, 4)) &&
  parsedRouteDate.getMonth() + 1 === Number(routeDate.slice(5, 7)) &&
  parsedRouteDate.getDate() === Number(routeDate.slice(8, 10))
const date = ref(isValidRouteDate ? routeDate : appStore.todayLocalDateString)
const loading = ref(false)
const chartView = ref('user')
const hourlyMetric = ref('amount')
const chartExpanded = ref(false)
const filtersExpanded = ref(false)
const { colors, baseOptions } = useChartTheme()

const headers = [
  { title: 'ID Transaksi', key: 'id' },
  { title: 'Tanggal dan Jam', key: 'createdAt' },
  { title: 'Total', key: 'total' },
  { title: 'Kasir', key: 'user.username' },
  { title: 'Pembayaran', key: 'paymentType' },
  { title: 'Detail', key: 'actions', sortable: false }
]

const items = ref([])
const showDetailDialog = ref(false)
const selectedTransaction = ref(null)
const kasirs = ref([])
const totalAmount = ref(0)
const amountPaymentType = ref({ cash: 0, debit: 0, credit: 0, transfer: 0 })
const selectedUser = ref('')
const selectedHour = ref('')

const userOptions = computed(() =>
  [...new Set(items.value.map((item) => item.user?.username).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map((username) => ({ title: username, value: username }))
)

const hourOptions = Array.from({ length: 24 }, (_, hour) => ({
  title: `${String(hour).padStart(2, '0')}:00`,
  value: String(hour)
}))

const filteredItems = computed(() =>
  items.value.filter((item) => {
    if (selectedUser.value && item.user?.username !== selectedUser.value) return false
    if (selectedHour.value !== '' && selectedHour.value != null) {
      const createdAt = new Date(item.createdAt)
      if (Number.isNaN(createdAt.getTime()) || String(createdAt.getHours()) !== selectedHour.value) {
        return false
      }
    }
    return true
  })
)

const kasirSummary = computed(() => {
  const total = kasirs.value.reduce((sum, kasir) => sum + kasir.amount, 0)
  return [...kasirs.value]
    .sort((a, b) => b.amount - a.amount)
    .map((kasir) => ({
      ...kasir,
      percent: total > 0 ? (kasir.amount / total) * 100 : 0
    }))
})

const donutData = computed(() => ({
  labels: kasirSummary.value.map((kasir) => kasir.username),
  datasets: [
    {
      data: kasirSummary.value.map((kasir) => kasir.amount),
      backgroundColor: kasirSummary.value.map(
        (_, index) => colors.value.series[index % colors.value.series.length]
      ),
      borderWidth: 2,
      borderColor: colors.value.surface,
      hoverOffset: 6
    }
  ]
}))

const donutOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '62%',
  onClick: (_event, elements) => {
    const index = elements[0]?.index
    if (index === undefined) return
    const username = kasirSummary.value[index]?.username
    if (username) selectedUser.value = selectedUser.value === username ? '' : username
  },
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        color: colors.value.text,
        usePointStyle: true,
        boxWidth: 8,
        padding: 16
      }
    },
    tooltip: {
      backgroundColor: colors.value.surface,
      titleColor: colors.value.text,
      bodyColor: colors.value.text,
      borderColor: colors.value.grid,
      borderWidth: 1,
      padding: 10,
      callbacks: {
        label: (context) => {
          const total = context.dataset.data.reduce((sum, value) => sum + Number(value), 0)
          const value = Number(context.parsed) || 0
          const percent = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0'
          return `${context.label}: ${formatRupiah(value)} (${percent}%)`
        }
      }
    }
  }
}))

const hourlyStats = computed(() => {
  const buckets = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    amount: 0,
    count: 0
  }))

  items.value.forEach((item) => {
    const createdAt = new Date(item.createdAt)
    if (Number.isNaN(createdAt.getTime())) return
    const bucket = buckets[createdAt.getHours()]
    bucket.amount += Number(item.total) || 0
    bucket.count += 1
  })

  return buckets
})

const hourlyBarData = computed(() => ({
  labels: hourlyStats.value.map((bucket) => bucket.label),
  datasets: [
    {
      label: hourlyMetric.value === 'amount' ? 'Penjualan' : 'Jumlah Transaksi',
      data: hourlyStats.value.map((bucket) => bucket[hourlyMetric.value]),
      backgroundColor: colors.value.bar,
      hoverBackgroundColor: colors.value.barHover,
      borderRadius: 4,
      maxBarThickness: 28
    }
  ]
}))

const hourlyBarOptions = computed(() => {
  const options = baseOptions.value
  const isCount = hourlyMetric.value === 'count'
  return {
    ...options,
    interaction: { mode: 'index', intersect: false },
    onClick: (_event, elements) => {
      const index = elements[0]?.index
      if (index === undefined) return
      const hour = String(hourlyStats.value[index]?.hour)
      selectedHour.value = selectedHour.value === hour ? '' : hour
    },
    scales: {
      ...options.scales,
      x: { ...options.scales.x, ticks: { ...options.scales.x.ticks, maxRotation: 0 } },
      y: {
        ...options.scales.y,
        ticks: {
          ...options.scales.y.ticks,
          callback: isCount
            ? (value) => new Intl.NumberFormat('id-ID').format(value)
            : options.scales.y.ticks.callback
        }
      }
    },
    plugins: {
      ...options.plugins,
      tooltip: {
        ...options.plugins.tooltip,
        callbacks: {
          ...options.plugins.tooltip.callbacks,
          label: (context) => {
            const bucket = hourlyStats.value[context.dataIndex]
            if (isCount) return `${context.parsed.y} transaksi`
            const suffix = bucket.count > 0 ? ` (${bucket.count} transaksi)` : ''
            return `${formatRupiah(context.parsed.y)}${suffix}`
          }
        }
      }
    }
  }
})

function remarkTotalPaymentType(item) {
  let remark = ''
  if (item.cash > 0) remark += `Cash: ${formatCurrency(item.cash)} `
  if (item.debit > 0) remark += `Debit: ${formatCurrency(item.debit)} `
  if (item.credit > 0) remark += `Kredit: ${formatCurrency(item.credit)} `
  if (item.transfer > 0) remark += `Transfer: ${formatCurrency(item.transfer)}`
  return remark.trim()
}

function formatDate(dateString) {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleString('id-ID')
}

function formatCurrency(value) {
  // Convert to number, default to 0 if conversion fails
  const number = Number(value) || 0
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(number)
}

function fetchData() {
  loading.value = true
  axiosGet('/penjualan/transaksi-harian', {
    auth: true,
    params: { tanggal: date.value }
  })
    .then((response) => {
      if (response.status === 200) {
        clearFilters()
        items.value = response.data || []
        if (items.value.length === 0) {
          appStore.snackbar('Tidak ada transaksi untuk tanggal tersebut.', 'info')
        } else {
          const temp = {}
          items.value.forEach((item) => {
            if (item.user && item.user.username) {
              if (!temp[item.user.username]) {
                temp[item.user.username] = {
                  username: item.user.username,
                  amount: 0,
                  cash: 0,
                  debit: 0,
                  credit: 0,
                  transfer: 0
                }
              }
              temp[item.user.username].amount += Number(item.total) || 0
              temp[item.user.username][item.paymentType] += Number(item.total) || 0
            }
          })
          kasirs.value = []
          amountPaymentType.value = { cash: 0, debit: 0, credit: 0, transfer: 0, remark: '' }
          totalAmount.value = 0
          Object.keys(temp).forEach((key) => {
            totalAmount.value += temp[key].amount
            let remark = ''
            if (temp[key].cash > 0) remark += `Cash: ${formatCurrency(temp[key].cash)} `
            if (temp[key].debit > 0) remark += `Debit: ${formatCurrency(temp[key].debit)} `
            if (temp[key].credit > 0) remark += `Kredit: ${formatCurrency(temp[key].credit)} `
            if (temp[key].transfer > 0) remark += `Transfer: ${formatCurrency(temp[key].transfer)}`
            const tValue = { ...temp[key], remark: remark.trim() }
            kasirs.value.push(tValue)

            amountPaymentType.value['cash'] += temp[key].cash
            amountPaymentType.value['debit'] += temp[key].debit
            amountPaymentType.value['credit'] += temp[key].credit
            amountPaymentType.value['transfer'] += temp[key].transfer
          })

          snackbar('Laporan transaksi harian berhasil dibuat.', 'success')
        }
      }
    })
    .finally(() => {
      loading.value = false
    })
}

function exportToExcel() {
  const data = items.value.map((item) => {
    const str = item.detailPenjualan.reduce((acc, value) => {
      const line = `${value.barang.nama} - ${value.jumlah} x ${formatCurrency(
        value.hargaSatuan
      )} = ${formatCurrency(value.subtotal)}`
      return acc ? `${acc}\n${line};` : `${line};`
    }, '')
    return {
      'ID Transaksi': item.id,
      Tanggal: formatDate(item.createdAt),
      Total: item.total,
      Kasir: item.user?.username || '-',
      Detail: str
    }
  })
  const ws = utils.json_to_sheet(data)
  for (let cell in ws) {
    if (cell.startsWith('D') && ws[cell].v) {
      ws[cell].s = { alignment: { wrapText: true } }
    }
  }
  const wb = utils.book_new()
  utils.book_append_sheet(wb, ws, `Transaksi ${date.value}`)
  writeFile(wb, `Laporan_Transaksi_Harian_${date.value}.xlsx`)
}

function showDetail(item) {
  selectedTransaction.value = item.raw
  showDetailDialog.value = true
}

function clearFilters() {
  selectedUser.value = ''
  selectedHour.value = ''
}

onMounted(fetchData)
</script>

<style scoped>
.chart-wrapper {
  position: relative;
  height: 260px;
}

.bar-wrapper {
  height: 300px;
}

.donut-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 8px;
  vertical-align: middle;
}
</style>
