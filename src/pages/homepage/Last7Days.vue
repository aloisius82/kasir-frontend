<template>
  <VCol v-if="appStore.isLogin && appStore.role === 'admin'" cols="12" md="6">
    <VCard :color="color" :variant="variant">
      <VCardTitle class="d-flex align-center">
        Penjualan 7 Hari Terakhir
        <VSpacer></VSpacer>
        <VBtnGroup class="mr-2" density="compact" variant="text">
          <VBtn :color="mode === 'chart' ? 'primary' : undefined" @click="mode = 'chart'">
            <VIcon>{{ mdiIcon.mdiChartBar }}</VIcon>
          </VBtn>
          <VBtn :color="mode === 'table' ? 'primary' : undefined" @click="mode = 'table'">
            <VIcon>{{ mdiIcon.mdiTableLarge }}</VIcon>
          </VBtn>
        </VBtnGroup>
        <VBtn icon size="small" variant="text" @click="fetchLast7DaysSales">
          <VIcon>{{ mdiIcon.mdiRefresh }}</VIcon>
        </VBtn>
      </VCardTitle>
      <VCardText>
        <div v-if="loading" class="d-flex justify-center py-12">
          <VProgressCircular color="primary" indeterminate></VProgressCircular>
        </div>
        <template v-else>
          <div class="d-flex mb-4 flex-wrap align-baseline">
            <span class="text-h5 font-weight-bold">{{ formatCurrency(totalSales) }}</span>
            <span class="text-caption ml-2">total 7 hari</span>
            <VSpacer></VSpacer>
            <span class="text-caption">Rata-rata {{ formatCurrency(averageSales) }}/hari</span>
          </div>

          <div v-if="!last7DaysSales.length" class="text-medium-emphasis py-8 text-center">
            Belum ada data penjualan.
          </div>
          <div v-else-if="mode === 'chart'" class="chart-wrapper">
            <Bar :data="chartData" :options="chartOptions" />
          </div>
          <VTable v-else density="compact">
            <thead>
              <tr>
                <th class="text-left">Tanggal</th>
                <th class="text-right">Total Penjualan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in last7DaysSales" :key="item.date">
                <td>{{ formatDate(item.date) }}</td>
                <td class="text-right">{{ formatCurrency(item.total) }}</td>
              </tr>
            </tbody>
          </VTable>
        </template>
        <p class="text-caption mb-0 mt-4">Data diperbarui setiap 5 menit</p>
      </VCardText>
    </VCard>
  </VCol>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import {
  VCol,
  VCard,
  VCardTitle,
  VCardText,
  VProgressCircular,
  VTable,
  VBtn,
  VBtnGroup,
  VIcon,
  VSpacer
} from 'vuetify/lib/components/index.mjs'
import { Bar } from 'vue-chartjs'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/appStore'
import { formatRupiah, useChartTheme } from '@/composables/useChartTheme'
import * as mdiIcon from '@mdi/js'

const appStore = useAppStore()
const router = useRouter()

const variant = ref('outlined')
const color = ref('indigo')
const last7DaysSales = ref([]) // Will hold array of {date, total}
const loading = ref(false)
const mode = ref('chart')
let intervalId = null

const { colors, baseOptions } = useChartTheme()

const averageSales = computed(() => {
  if (!last7DaysSales.value || last7DaysSales.value.length === 0) {
    return 0
  }
  const total = last7DaysSales.value.reduce((sum, item) => sum + Number(item.total ?? 0), 0)
  return total / last7DaysSales.value.length
})

const totalSales = computed(() =>
  last7DaysSales.value.reduce((sum, item) => sum + Number(item.total ?? 0), 0)
)

const chartData = computed(() => ({
  labels: last7DaysSales.value.map((item) => formatDateShort(item.date)),
  datasets: [
    {
      label: 'Total Penjualan',
      data: last7DaysSales.value.map((item) => Number(item.total ?? 0)),
      backgroundColor: colors.value.bar,
      hoverBackgroundColor: colors.value.barHover,
      borderRadius: 6,
      maxBarThickness: 48
    }
  ]
}))

const chartOptions = computed(() => ({
  ...baseOptions.value,
  onClick: (_event, elements) => {
    const index = elements[0]?.index
    const selectedDay = last7DaysSales.value[index]
    if (typeof selectedDay?.date !== 'string') return

    router.push({
      path: '/laporan',
      query: { vtab: 'transaksi-harian', date: selectedDay.date.slice(0, 10) }
    })
  },
  onHover: (event, elements) => {
    event.native?.target?.style?.setProperty('cursor', elements.length ? 'pointer' : 'default')
  }
}))

const formatCurrency = formatRupiah

const formatDate = (dateString) => {
  const options = { year: 'numeric', month: 'long', day: 'numeric' }
  return new Date(dateString).toLocaleDateString('id-ID', options)
}

const formatDateShort = (dateString) => {
  const options = { day: 'numeric', month: 'short' }
  return new Date(dateString).toLocaleDateString('id-ID', options)
}

const fetchLast7DaysSales = async () => {
  loading.value = true
  try {
    const response = await appStore.axiosGet('/penjualan/last7days')
    if (response && response.data && Array.isArray(response.data)) {
      // API returns a direct array: [ { date: '...', total: ... } ]
      last7DaysSales.value = response.data
    } else {
      last7DaysSales.value = []
    }
  } catch (error) {
    console.error('Failed to fetch last 7 days sales:', error)
    last7DaysSales.value = [] // Reset on error
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchLast7DaysSales()
  intervalId = setInterval(fetchLast7DaysSales, 300000) // 5 minutes
})

onUnmounted(() => {
  if (intervalId) {
    clearInterval(intervalId)
  }
})
</script>

<style scoped>
.chart-wrapper {
  position: relative;
  height: 280px;
}
</style>
