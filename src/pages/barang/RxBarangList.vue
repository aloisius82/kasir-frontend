<template>
  <VContainer fluid>
    <VCard>
      <VCardTitle class="d-flex align-center justify-space-between">
        Daftar Penerimaan Barang
        <VBtn color="primary" to="/formrxbarang">Penerimaan Baru</VBtn>
      </VCardTitle>
      <VCardText>
        <VRow class="mb-2">
          <VCol cols="12" md="4">
            <VSelect
              v-model="supplierFilter"
              :items="supplierItems"
              clearable
              density="compact"
              hide-details
              item-title="nama"
              item-value="value"
              label="Supplier"
            />
          </VCol>
          <VCol cols="12" md="4">
            <VAutocomplete
              v-model="barangFilter"
              :items="barangItems"
              clearable
              density="compact"
              hide-details
              item-title="nama"
              item-value="value"
              label="Barang"
            />
          </VCol>
          <VCol cols="12" md="4">
            <VSelect
              v-model="statusFilter"
              :items="statusOptions"
              clearable
              density="compact"
              hide-details
              label="Status"
            />
          </VCol>
        </VRow>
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
          :items="filteredItems"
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
          <template #item.supplier="{ item }">
            {{ item.raw.supplier?.nama || '-' }}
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
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VDataTable } from 'vuetify/labs/VDataTable'
import * as mdiIcon from '@mdi/js'
import { useAppStore } from '@/stores/appStore'

const { axiosGet, snackbar } = useAppStore()
const route = useRoute()
const router = useRouter()

const headers = [
  { title: 'ID', key: 'id' },
  { title: 'Tanggal', key: 'tanggal' },
  { title: 'No. Referensi', key: 'noReferensi' },
  { title: 'Supplier', key: 'supplier' },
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
const supplierItems = ref([])
const barangItems = ref([])

const statusOptions = [
  { title: 'Open', value: 'open' },
  { title: 'Terima', value: 'terima' },
  { title: 'Close', value: 'close' },
  { title: 'Lunas', value: 'lunas' },
  { title: 'Jatuh Tempo', value: 'jatuh_tempo' },
  { title: 'Cancel', value: 'cancel' }
]

const supplierFilter = ref(queryValue(route.query.supplier))
const barangFilter = ref(queryValue(route.query.barang))
const statusFilter = ref(queryValue(route.query.status))

const filteredItems = computed(() => {
  let result = items.value

  if (supplierFilter.value) {
    result = result.filter((item) => {
      const supplierId = item.supplierId ?? item.supplier?.id ?? item.supplier?.supplierID
      return supplierId != null && String(supplierId) === String(supplierFilter.value)
    })
  }

  if (barangFilter.value) {
    result = result.filter((item) =>
      (item.detailPenerimaan || []).some((detail) => {
        const barangId = detail.barangId ?? detail.barang?.id
        return barangId != null && String(barangId) === String(barangFilter.value)
      })
    )
  }

  if (statusFilter.value) {
    result = result.filter((item) => item.status === statusFilter.value)
  }

  return result
})

function queryValue(value) {
  const queryValue = Array.isArray(value) ? value[0] : value
  return queryValue == null ? '' : String(queryValue)
}

watch(
  () => [route.query.supplier, route.query.barang, route.query.status],
  ([supplier, barang, status]) => {
    supplierFilter.value = queryValue(supplier)
    barangFilter.value = queryValue(barang)
    statusFilter.value = queryValue(status)
  }
)

watch([supplierFilter, barangFilter, statusFilter], ([supplier, barang, status]) => {
  const query = { ...route.query }
  if (supplier) query.supplier = String(supplier)
  else delete query.supplier
  if (barang) query.barang = String(barang)
  else delete query.barang
  if (status) query.status = String(status)
  else delete query.status
  router.replace({ query })
})

async function fetchSuppliers() {
  try {
    const response = await axiosGet('/supplier')
    if (response.status !== 200) {
      snackbar('Gagal mengambil daftar supplier', 'error')
      return
    }

    const suppliers = Array.isArray(response.data) ? response.data : response.data?.data
    if (!Array.isArray(suppliers)) {
      throw new Error('Invalid supplier list response')
    }

    supplierItems.value = suppliers
      .map((supplier) => ({
        value: supplier.id ?? supplier.supplierID ?? supplier.supplierId,
        nama: supplier.nama
      }))
      .filter((supplier) => supplier.value != null && supplier.nama)
      .map((supplier) => ({ ...supplier, value: String(supplier.value) }))
  } catch (error) {
    console.error(error)
    snackbar('Terjadi kesalahan saat mengambil daftar supplier', 'error')
  }
}

async function fetchBarang() {
  try {
    const response = await axiosGet('/barang')
    if (response.status !== 200 || !Array.isArray(response.data)) {
      snackbar('Gagal mengambil daftar barang', 'error')
      return
    }

    barangItems.value = response.data.map((barang) => ({
      value: String(barang.id),
      nama: barang.nama
    }))
  } catch (error) {
    console.error(error)
    snackbar('Terjadi kesalahan saat mengambil daftar barang', 'error')
  }
}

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
  fetchSuppliers()
  fetchBarang()
})
</script>
