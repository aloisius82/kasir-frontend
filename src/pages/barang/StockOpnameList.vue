<template>
  <VContainer fluid>
    <VCard>
      <VCardTitle class="d-flex align-center justify-space-between">
        Daftar Stock Opname
        <VBtn :to="'/formstockopname?id=new'" color="primary"> New Stock Opname </VBtn>
      </VCardTitle>
      <VCardText>
        <VTextField
          v-model="search"
          class="mb-4"
          clearable
          density="compact"
          hide-details
          label="Cari stock opname"
          :prepend-inner-icon="mdiIcon.mdiMagnify"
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
          <template #item.createdAt="{ item }">
            {{ formatDateTime(item.raw.createdAt) }}
          </template>
          <template #item.updatedAt="{ item }">
            {{ formatDateTime(item.raw.updatedAt) }}
          </template>
          <template #item.remark="{ item }">
            {{ item.raw.remark || '-' }}
          </template>
          <template #item.status="{ item }">
            <VChip :color="item.raw.status === 'open' ? 'success' : 'secondary'" size="small">
              {{ item.raw.status }}
            </VChip>
          </template>
          <template #item.actions="{ item }">
            <VBtn :to="`/formstockopname?id=${item.raw.id}`" size="small" variant="text">
              Detail
            </VBtn>
          </template>
        </VDataTable>
      </VCardText>
    </VCard>
  </VContainer>
</template>

<script setup>
import { ref } from 'vue'
import { VDataTable } from 'vuetify/labs/VDataTable'
import * as mdiIcon from '@mdi/js'

const { axiosGet, axiosDelete, snackbar } = useAppStore()

const headers = [
  { title: 'ID', key: 'id' },
  { title: 'Tanggal', key: 'tanggal' },
  { title: 'ID Pengguna', key: 'userId' },
  { title: 'Keterangan', key: 'remark' },
  { title: 'Dibuat', key: 'createdAt' },
  { title: 'Diperbarui', key: 'updatedAt' },
  { title: 'Status', key: 'status' },
  { title: 'Aksi', key: 'actions', sortable: false }
]

const search = ref('')
const items = ref([])

function formatDate(value) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(value))
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta'
  }).format(new Date(value))
}

function fetchStockOpnameList() {
  axiosGet('/barang/stock-opname').then((response) => {
    if (response.status === 200) {
      items.value = response.data
    } else {
      snackbar('Gagal mengambil data stock opname', 'error')
    }
  })
}

onMounted(() => {
  fetchStockOpnameList()
})
</script>
