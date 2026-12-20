<template>
  <VContainer fluid>
    <VRow>
      <VCol cols="12" md="3">
        <VTextField
          v-model="month"
          density="compact"
          hide-details
          label="Pilih Bulan"
          type="month"
        />
      </VCol>
      <VCol cols="12" md="4">
        <VBtn color="primary" @click="buatLaporan">Buat</VBtn>
        <VBtn :disabled="!listBarang.length" class="ml-2" color="success" @click="exportToExcel"
          >Export Excel</VBtn
        >
      </VCol>
    </VRow>
    <VRow>
      <VCol v-if="listBarang.length" cols="12">
        <div class="d-flex align-center mb-2">
          <span class="text-subtitle-1 font-weight-medium">Top Barang Bulan Ini</span>
          <VSpacer></VSpacer>
          <VBtnGroup density="compact" variant="text">
            <VBtn
              :color="chartMetric === 'amount' ? 'primary' : undefined"
              size="small"
              @click="chartMetric = 'amount'"
            >
              Omzet
            </VBtn>
            <VBtn
              :color="chartMetric === 'jumlah' ? 'primary' : undefined"
              size="small"
              @click="chartMetric = 'jumlah'"
            >
              Terjual
            </VBtn>
          </VBtnGroup>
        </div>
        <div class="chart-wrapper">
          <Bar :data="chartData" :options="chartOptions" />
        </div>
      </VCol>
    </VRow>
    <VRow>
      <VCol cols="12">
        <VDataTableServer
          v-model:items-per-page="itemsPerPage"
          :headers="headers"
          :items="listBarang"
          :items-length="totalItems"
          @update:options="loadItems"
        >
          <template #item.hargaSatuan="{ item }">
            {{ formatCurrency(item.raw.hargaSatuan) }}
          </template>
          <template #item.amount="{ item }">
            {{ formatCurrency(item.raw.amount) }}
          </template>
        </VDataTableServer>
      </VCol>
    </VRow>
  </VContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { VDataTableServer } from 'vuetify/labs/VDataTable'
import { Bar } from 'vue-chartjs'
import { useAppStore } from '@/stores/appStore'
import { formatRupiah, useChartTheme } from '@/composables/useChartTheme'
import { utils, writeFile } from 'xlsx'

const appStore = useAppStore()
const { axiosGet } = appStore

const month = ref(new Date().toISOString().substring(0, 7))
const chartMetric = ref('jumlah')

const listBarang = ref([])
const totalItems = ref(0)
const itemsPerPage = ref(10)

const { colors, baseOptions } = useChartTheme()

const topBarang = computed(() =>
  [...listBarang.value]
    .sort((a, b) => Number(b[chartMetric.value] ?? 0) - Number(a[chartMetric.value] ?? 0))
    .slice(0, 8)
)

const chartData = computed(() => ({
  labels: topBarang.value.map((item) =>
    item.nama.length > 18 ? `${item.nama.slice(0, 18)}…` : item.nama
  ),
  datasets: [
    {
      label: chartMetric.value === 'amount' ? 'Total Penjualan' : 'Jumlah Terjual',
      data: topBarang.value.map((item) => Number(item[chartMetric.value] ?? 0)),
      backgroundColor: colors.value.bar,
      hoverBackgroundColor: colors.value.barHover,
      borderRadius: 6,
      maxBarThickness: 40
    }
  ]
}))

const chartOptions = computed(() => {
  const base = baseOptions.value
  const isJumlah = chartMetric.value === 'jumlah'
  return {
    ...base,
    plugins: {
      ...base.plugins,
      tooltip: {
        ...base.plugins.tooltip,
        callbacks: {
          label: (context) =>
            isJumlah
              ? `${Number(context.parsed.y) || 0} terjual`
              : formatRupiah(Number(context.parsed.y) || 0)
        }
      }
    },
    scales: {
      ...base.scales,
      y: {
        ...base.scales.y,
        ticks: {
          ...base.scales.y.ticks,
          callback: isJumlah
            ? (value) => new Intl.NumberFormat('id-ID').format(value)
            : base.scales.y.ticks.callback
        }
      }
    }
  }
})

const headers = ref([
  { title: 'Nama Barang', key: 'nama' },
  { title: 'Terjual', key: 'jumlah', align: 'end' },
  { title: 'Harga Jual', key: 'hargaSatuan', align: 'end' },
  { title: 'Total Penjualan', key: 'amount', align: 'end' }
])

const formatCurrency = (value) => {
  const number = Number(value) || 0
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(number)
}

const searchLaporanBulanan = (page = 1) => {
  console.log('Mencari laporan bulanan untuk:', month.value)
  axiosGet('/penjualan/report/monthly-items', {
    auth: true,
    params: { month: month.value, num: itemsPerPage.value, page }
  }).then((response) => {
    if (response.status === 200) {
      listBarang.value = response.data
      // totalItems.value = response.data.total
    }
  })
}

const buatLaporan = () => {
  searchLaporanBulanan(1)
}

const exportToExcel = () => {
  const data = listBarang.value.map((item) => ({
    'Nama Barang': item.nama,
    Terjual: item.jumlah,
    'Harga Jual': item.hargaSatuan,
    'Total Penjualan': item.amount
  }))
  const ws = utils.json_to_sheet(data)
  const wb = utils.book_new()
  utils.book_append_sheet(wb, ws, 'Penjualan Bulanan')
  writeFile(wb, `Laporan_Penjualan_Bulanan_${month.value}.xlsx`)
}

const loadItems = (options) => {
  searchLaporanBulanan(options.page)
}
</script>

<style scoped>
.chart-wrapper {
  position: relative;
  height: 300px;
}
</style>
