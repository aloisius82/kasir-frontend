<template>
  <VCard>
    <VTabs v-model="tab">
      <VTab value="laporan-harian"> Penjualan Harian </VTab>
      <VTab value="transaksi-harian"> Transaksi Harian </VTab>
      <VTab v-if="lapBulananRole.includes(appStore.role)" value="laporan-bulanan">
        Penjualan Bulanan
      </VTab>
    </VTabs>

    <VWindow v-model="tab">
      <VWindowItem value="laporan-harian">
        <LapHarian />
      </VWindowItem>
      <VWindowItem value="transaksi-harian">
        <LapTransHarian />
      </VWindowItem>
      <VWindowItem value="laporan-bulanan">
        <LapPenjualanBulanan />
      </VWindowItem>
    </VWindow>
  </VCard>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LapHarian from './LapHarian.vue'
import LapTransHarian from './LapTransHarian.vue'
import LapPenjualanBulanan from './LapPenjualanBulanan.vue'
import { useAppStore } from '@/stores/appStore'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()

const lapBulananRole = ['admin']
const reportTabs = ['laporan-harian', 'transaksi-harian', 'laporan-bulanan']

const getAvailableTab = (value) => {
  if (
    typeof value === 'string' &&
    reportTabs.includes(value) &&
    (value !== 'laporan-bulanan' || lapBulananRole.includes(appStore.role))
  ) {
    return value
  }
  return 'laporan-harian'
}

const tab = ref(getAvailableTab(route.query.vtab))

watch(
  () => route.query.vtab,
  (value) => {
    tab.value = getAvailableTab(value)
  }
)

watch(tab, (value) => {
  if (route.query.vtab === value) return
  router.replace({ query: { ...route.query, vtab: value } })
})

onMounted(() => {
  appStore.setPageTitle('Laporan')
})
</script>
