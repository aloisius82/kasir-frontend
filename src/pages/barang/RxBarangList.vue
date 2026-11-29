<template>
  <VContainer fluid>
    <VCard>
      <VCardTitle class="d-flex align-center justify-space-between">
        Daftar Penerimaan Barang
        <VBtn color="primary" to="/formrxbarang">Penerimaan Baru</VBtn>
      </VCardTitle>
      <VCardText>
        <VTextField
          v-model="search"
          :prepend-inner-icon="mdiIcon.mdiMagnify"
          class="mb-4"
          clearable
          density="compact"
          hide-details
          label="Cari penerimaan barang"
        />
        <VDataTable
          :headers="headers"
          :items="items"
          :items-per-page="10"
          :search="search"
          item-value="id"
        >
          <template #item.tanggal="{ item }">
            {{ formatDate(item.raw.tanggal) }}
          </template>
          <template #item.total="{ item }">
            {{ formatTotal(item.raw.total) }}
          </template>
          <template #item.user="{ item }">
            {{ item.raw.user?.username || '-' }}
          </template>
          <template #item.noReferensi="{ item }">
            {{ item.raw.noReferensi || '-' }}
          </template>
          <template #item.orderId="{ item }">
            {{ item.raw.orderId ?? '-' }}
          </template>
          <template #item.pengirim="{ item }">
            {{ item.raw.pengirim || '-' }}
          </template>
          <template #item.remark="{ item }">
            {{ item.raw.remark || '-' }}
          </template>
          <template #item.createdAt="{ item }">
            {{ formatDateTime(item.raw.createdAt) }}
          </template>
          <template #item.status="{ item }">
            <VChip
              :color="item.raw.status === 'open' ? 'success' : 'secondary'"
              size="small"
              @click="() => goDetailRxBarang(item.raw.id)"
            >
              {{ item.raw.status }}
            </VChip>
          </template>
        </VDataTable>
      </VCardText>
    </VCard>
  </VContainer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { VDataTable } from 'vuetify/labs/VDataTable'
import * as mdiIcon from '@mdi/js'
import { useAppStore } from '@/stores/appStore'

const { axiosGet, snackbar } = useAppStore()
const router = useRouter()

const headers = [
  { title: 'ID', key: 'id' },
  { title: 'Tanggal', key: 'tanggal' },
  { title: 'No. Referensi', key: 'noReferensi' },
  { title: 'ID Order', key: 'orderId' },
  { title: 'Pengirim', key: 'pengirim' },
  { title: 'Total', key: 'total', align: 'end' },
  { title: 'Pengguna', key: 'user' },
  { title: 'Keterangan', key: 'remark' },
  { title: 'Dibuat', key: 'createdAt' },
  { title: 'Status', key: 'status' }
]

const search = ref('')
const items = ref([])

function goDetailRxBarang(id) {
  // window.location.href = `/formrxbarang?id=${id}`
  router.push({ path: '/formrxbarang', query: { id } })
}

function formatDate(value) {
  if (!value) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(value))
}

function formatDateTime(value) {
  if (!value) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta'
  }).format(new Date(value))
}

function formatTotal(value) {
  const total = Number(value)
  if (!Number.isFinite(total)) return value ?? '-'

  return new Intl.NumberFormat('id-ID').format(total)
}

async function fetchPenerimaanList() {
  try {
    const response = await axiosGet('/penerimaan-barang')
    if (response.status === 200 && Array.isArray(response.data)) {
      items.value = response.data
    } else {
      snackbar('Gagal mengambil data penerimaan barang', 'error')
    }
  } catch (error) {
    console.error(error)
    snackbar('Terjadi kesalahan saat mengambil data penerimaan barang', 'error')
  }
}

onMounted(() => {
  fetchPenerimaanList()
})
</script>
