<template>
  <div class="d-flex justify-end mb-2">
    <VContainer fluid>
      <VCard>
        <VCardTitle>Stock Opname </VCardTitle>
        <VCardText>
          <VForm ref="form">
            <VRow>
              <VCol cols="12">
                <VTextField v-model="tanggal" label="Tanggal" type="date"></VTextField>
              </VCol>
              <VCol cols="12">
                <VTextField v-model="soStatus" label="Status" readonly></VTextField>
              </VCol>
              <VCol cols="12">
                <VTextField
                  v-model="keterangan"
                  :disabled="stage != null"
                  label="Keterangan"
                  type="text"
                ></VTextField>
              </VCol>
              <VCol cols="12">
                <VTextField
                  v-model="stockOpnameId"
                  readonly
                  label="ID Stock Opname"
                  type="text"
                ></VTextField>
              </VCol>
            </VRow>
            <VRow>
              <VCol v-if="stage == null" cols="1">
                <VBtn color="primary" @click="startStockOpname">mulai</VBtn>
              </VCol>
              <VCol v-if="stage == 'adding'" cols="1">
                <VBtn color="primary" @click="addBarang">Tambah</VBtn>
              </VCol>
              <VCol v-if="stage == 'adding'" cols="1">
                <VBtn color="primary" @click="completeStockOpname">Selesai</VBtn>
              </VCol>
              <VCol v-if="stage == 'completed'" cols="1">
                <VBtn color="primary" @click="newStockOpname">Baru</VBtn>
              </VCol>
              <VCol v-if="stage == 'completed'" cols="1">
                <VBtn color="primary" @click="exportStockOpname">Export</VBtn>
              </VCol>
            </VRow>
            <VRow>
              <VCol cols="12">
                <VDataTable
                  :headers="headers"
                  :items="stockOpnameItems"
                  :items-per-page="-1"
                  class="elevation-1"
                >
                  <template #item.qtyFisik="{ item }">
                    <VTextField
                      v-model.number="item.raw.qtyFisik"
                      type="number"
                      density="compact"
                      hide-details
                      @update:model-value="calculateSelisih(item.raw)"
                    ></VTextField>
                  </template>
                  <template #item.actions="{ item }">
                    <VBtn
                      v-if="soStatus == 'open'"
                      :icon="mdiIcon.mdiPencil"
                      size="small"
                      color="primary"
                      variant="text"
                      @click="editBarang(item.raw)"
                    />
                  </template>
                </VDataTable>
              </VCol>
            </VRow>
          </VForm>
        </VCardText>
        <!-- <VCardActions>
          <VBtn color="primary" @click="submit">Submit</VBtn>
        </VCardActions> -->
      </VCard>
      <FormAddStockOpname
        :detail="detailEdit"
        :show="showAddStockOpname"
        :stockOpnameID="stockOpnameId"
        @onAddItem="handleAddItem"
        @onEditItem="handleEditItem"
      />
    </VContainer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { VDataTable } from 'vuetify/labs/VDataTable'
import { useBarangStore } from '@/stores/barangStore'
import { storeToRefs } from 'pinia'
const route = useRoute()
// const router = useRouter()
import { useAppStore } from '@/stores/appStore'
import FormAddStockOpname from './FormAddStockOpname.vue'
import * as mdiIcon from '@mdi/js'
import * as XLSX from 'xlsx'

const { axiosGet, snackbar, axiosPost, axiosPut } = useAppStore()

const showAddStockOpname = ref(false)
// const tanggal = ref('')
const { todayLocalDateString } = useAppStore()
const tanggal = ref(todayLocalDateString)
const keterangan = ref('')
const form = ref(null)
const soStatus = ref('')

const listBarang = ref([])
const filterBarang = ref('')
const stockOpnameItems = ref([])

const searchTerm = ref('')

const stage = ref(null)

const stockOpnameId = ref('')

const detailEdit = ref(null)

const headers = [
  { title: 'Nama Barang', key: 'namaBarang', width: '30%' },
  { title: 'Stok Fisik', key: 'countQty', align: 'center', width: '150px' },
  { title: 'DataBase', key: 'dbQty', align: 'center', width: '150px' },
  { title: 'Selisih', key: 'selisih', align: 'center', width: '150px' },
  { title: 'Keterangan', key: 'remark', width: '30%' },
  { title: 'Aksi', key: 'actions', align: 'center', width: '100px' }
]

watch(searchTerm, (newVal) => {
  if (newVal) {
    filterBarang.value = listBarang.value.filter((b) =>
      b.nama.toLowerCase().includes(newVal.toLowerCase())
    )
  } else {
    filterBarang.value = []
  }
})

const exportStockOpname = () => {
  console.log('Export stock opname called')
  const data = stockOpnameItems.value.map((row) => {
    return {
      'Nama Barang': row.namaBarang,
      barcode: row.barcode,
      'Fisik Qty': row.countQty,
      'DataBase Qty': row.dbQty,
      Penjualan: '-',
      Pembelian: '-',
      Remark: row.remark
    }
  })
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Barang')
  XLSX.writeFile(wb, `StockOpname_${tanggal.value.toString()}.xlsx`)
  console.log(data)
}

const addBarang = () => {
  console.log('addBarang called')
  detailEdit.value = null
  showAddStockOpname.value = true
}

async function startStockOpname() {
  axiosPost('/barang/stock-opname', {
    tanggal: tanggal.value,
    remark: keterangan.value
  })
    .then((response) => {
      stockOpnameId.value = `${response.data.id}`
      snackbar('Stock opname berhasil dibuat', 'success')
      stage.value = 'adding'
      soStatus.value = response.data.status
    })
    .catch(() => {
      snackbar('Gagal membuat stock opname', 'error')
    })
  // await fetchBarang()
}

const editBarang = (item) => {
  console.log('editBarang called with item:', item)
  detailEdit.value = item
  showAddStockOpname.value = true
  // You can pass the item to the FormAddStockOpname component if needed
}
async function completeStockOpname() {
  // stage.value = 'completed'
  // console.log('submit', {
  //   tanggal: tanggal.value,
  //   keterangan: keterangan.value,
  //   items: stockOpnameItems.value
  // })
  axiosPut(`/barang/stock-opname-close/${stockOpnameId.value}`, {
    tanggal: tanggal.value,
    remark: keterangan.value,
    items: stockOpnameItems.value
  })
    .then((res) => {
      snackbar('Stock opname berhasil diselesaikan', 'success')
      stage.value = 'completed'
      soStatus.value = res.data.status
    })
    .catch(() => {
      snackbar('Gagal menyelesaikan stock opname', 'error')
    })
}

async function newStockOpname() {
  stage.value = null
  stockOpnameId.value = null
  tanggal.value = todayLocalDateString
  keterangan.value = ''
  stockOpnameItems.value = []
}

const handleAddItem = (payload) => {
  console.log('handleAddItem called with payload:', payload)
  const { affterAction, nama, Jumlah, remark } = payload
  refreshServerData()
  if (affterAction === 'close') {
    showAddStockOpname.value = false
  }
}

const handleEditItem = (payload) => {
  console.log(payload)
  refreshServerData()
  showAddStockOpname.value = false
}

const refreshServerData = (param = null) => {
  console.log('refreshServerData called')
  const reqParm = param || stockOpnameId.value
  axiosGet(`/barang/stock-opname/${reqParm || 'open'}`).then((res) => {
    if (res.status == 200 || res.status == 201) {
      console.log('Stock opname data refreshed successfully')
      console.log('Fetched stock opname items:', res.data)
      if (res.data == null || res.data == '') {
        const tanggal = new Date()
        stockOpnameId.value = ''
        tanggal.value = tanggal.toLocaleString()
        keterangan.value = ''
        soStatus.value = ''
        return
      }
      const tanggal = new Date(res.data.tanggal)
      stockOpnameId.value = String(res.data.id)
      tanggal.value = tanggal.toLocaleString()
      keterangan.value = res.data.remark
      soStatus.value = res.data.status
      //'open','deleted','close','cancel','validate'
      if (['open'].includes(res.data.status)) {
        stage.value = 'adding'
      } else if (['close'].includes(res.data.status)) {
        stage.value = 'completed'
      }
      stockOpnameItems.value = res.data.detailStockOpnames
    } else {
      console.error('Failed to refresh stock opname data')
      snackbar('Gagal mengambil data stock opname', 'error')
    }
  })
  // Implement your logic here
}

onMounted(() => {
  const id = route.query.id
  showAddStockOpname.value = false
  if (id == 'new') {
    newStockOpname()
  } else if (id) {
    refreshServerData(id)
  } else {
    refreshServerData()
  }
})

const calculateSelisih = (item) => {
  item.selisih = item.qtyFisik - item.qty
}

const removeBarang = (item) => {
  const index = stockOpnameItems.value.indexOf(item)
  if (index > -1) {
    stockOpnameItems.value.splice(index, 1)
  }
}
</script>
