<template>
  <div class="d-flex justify-end mb-2">
    <VContainer fluid>
      <VCard>
        <VCardTitle>Form Retur Supplier</VCardTitle>
        <VCardText>
          <VForm ref="formRef" @submit.prevent="submitForm">
            <VRow>
              <VCol cols="12">
                <VTextField
                  v-model="form.tanggal"
                  label="Tanggal"
                  type="date"
                  required
                ></VTextField>
              </VCol>
              <VCol cols="12">
                <VTextField
                  v-model="form.noReferensi"
                  label="No. Referensi"
                  type="text"
                  required
                ></VTextField>
              </VCol>
              <VCol cols="12">
                <VAutocomplete
                  v-model="selectedSupplier"
                  :items="supplierItems"
                  clearable
                  item-title="nama"
                  item-value="supplierID"
                  label="Supplier"
                  return-object
                ></VAutocomplete>
              </VCol>
              <VCol cols="12">
                <VTextarea v-model="form.remark" label="Remark" rows="3"></VTextarea>
              </VCol>
            </VRow>

            <VDialog v-model="showBarangDialog" max-width="700">
              <template #activator="{ props }">
                <VBtn color="primary" v-bind="props">Tambah Barang</VBtn>
              </template>
              <VCard>
                <VCardTitle>Form Barang Retur</VCardTitle>
                <VCardText>
                  <VRow>
                    <VCol cols="12">
                      <VAutocomplete
                        v-model="selectedBarang"
                        v-model:search="searchTerm"
                        :items="filteredBarang"
                        clearable
                        item-title="nama"
                        label="Cari barang..."
                        return-object
                        @update:model-value="onBarangSelected"
                      />
                    </VCol>
                    <VCol cols="12" md="6">
                      <VTextField
                        v-model.number="detailForm.jumlah"
                        label="Jumlah"
                        step="1"
                        type="number"
                      />
                    </VCol>
                    <VCol cols="12" md="6">
                      <VTextField
                        v-model.number="detailForm.hargaBeli"
                        label="Harga Beli"
                        required
                        step="0.01"
                        type="number"
                      />
                    </VCol>
                    <VCol cols="12" md="6">
                      <VTextField
                        :model-value="detailForm.subtotal"
                        label="Subtotal"
                        readonly
                        step="0.01"
                        type="number"
                      />
                    </VCol>
                    <VCol cols="12" md="6">
                      <VTextField v-model="detailForm.batch" label="Batch" type="text" />
                    </VCol>
                    <VCol cols="12">
                      <VTextField
                        v-model="detailForm.expired"
                        label="Tanggal Kedaluwarsa"
                        type="date"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VTextarea
                        v-model="detailForm.alasan"
                        label="Alasan Retur"
                        rows="2"
                      ></VTextarea>
                    </VCol>
                  </VRow>
                </VCardText>
                <VCardActions>
                  <VSpacer />
                  <VBtn variant="text" @click="showBarangDialog = false">Tutup</VBtn>
                  <VBtn :disabled="!isDetailValid" color="primary" @click="addDetail(false)">
                    Tambah ke Daftar dan Baru
                  </VBtn>
                  <VBtn :disabled="!isDetailValid" color="primary" @click="addDetail(true)">
                    Tambahkan ke Daftar dan Tutup
                  </VBtn>
                </VCardActions>
              </VCard>
            </VDialog>

            <VRow>
              <VCol cols="12">
                <VDataTable
                  :headers="headers"
                  :items="form.details"
                  :items-per-page="-1"
                  class="elevation-1"
                  no-data-text="Belum ada barang."
                >
                  <template #item.no="{ index }">
                    {{ index + 1 }}
                  </template>
                  <template #item.actions="{ item }">
                    <VBtn color="error" size="small" @click="removeDetail(item.raw)">Hapus</VBtn>
                  </template>
                  <template #tfoot>
                    <tfoot>
                      <tr class="font-weight-bold">
                        <td class="text-end" colspan="5">Total</td>
                        <td class="text-end">{{ total }}</td>
                        <td colspan="4"></td>
                      </tr>
                    </tfoot>
                  </template>
                </VDataTable>
              </VCol>
            </VRow>
            <VRow>
              <VCol class="d-flex justify-end ga-2" cols="12">
                <VBtn type="button" variant="text" @click="cancelForm">Batal</VBtn>
                <VBtn color="primary" type="submit">Simpan Retur</VBtn>
              </VCol>
            </VRow>
          </VForm>
        </VCardText>
      </VCard>
    </VContainer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { VDataTable } from 'vuetify/labs/VDataTable'
import { useAppStore } from '@/stores/appStore'

const emit = defineEmits(['submit'])
const router = useRouter()

const { axiosGet, axiosPost, snackbar, todayLocalDateString } = useAppStore()

const newDetail = () => ({
  barangId: null,
  namaBarang: '',
  barcode: '',
  jumlah: 0,
  hargaBeli: 0,
  subtotal: 0,
  batch: '',
  expired: '',
  alasan: ''
})

const headers = [
  { title: 'No.', key: 'no', sortable: false, width: '80px' },
  { title: 'Barang', key: 'namaBarang', width: '120px' },
  { title: 'Barcode', key: 'barcode', width: '120px' },
  { title: 'Jumlah', key: 'jumlah', align: 'center', width: '100px' },
  { title: 'Harga Beli', key: 'hargaBeli', align: 'end', width: '140px' },
  { title: 'Subtotal', key: 'subtotal', align: 'end', width: '140px' },
  { title: 'Batch', key: 'batch', width: '120px' },
  { title: 'Tanggal Kedaluwarsa', key: 'expired', width: '160px' },
  { title: 'Alasan Retur', key: 'alasan', width: '200px' },
  { title: 'Aksi', key: 'actions', sortable: false, align: 'center', width: '100px' }
]

const barangItems = ref([])
const filteredBarang = ref([])
const supplierItems = ref([])
const selectedBarang = ref(null)
const searchTerm = ref('')
const showBarangDialog = ref(false)
const detailForm = reactive(newDetail())
const submittedJson = ref('')
const formRef = ref(null)
const errors = reactive({
  tanggal: false,
  noReferensi: false,
  details: false
})
const form = reactive({
  id: null,
  tanggal: todayLocalDateString,
  noReferensi: '',
  supplierId: null,
  supplierNama: null,
  remark: '',
  details: []
})

const selectedSupplier = computed({
  get: () =>
    supplierItems.value.find(
      (supplier) => String(supplier.supplierID) === String(form.supplierId)
    ) ?? null,
  set: (supplier) => {
    form.supplierId = supplier?.supplierID ?? null
    form.supplierNama = supplier?.nama ?? null
  }
})

const total = computed(
  () =>
    Math.round(
      form.details.reduce((sum, detail) => sum + (Number(detail.subtotal) || 0), 0) * 100
    ) / 100
)

const isDetailValid = computed(() => {
  const jumlah = Number(detailForm.jumlah)
  const hargaBeli = Number(detailForm.hargaBeli)

  return (
    selectedBarang.value !== null &&
    detailForm.jumlah !== '' &&
    detailForm.jumlah !== null &&
    Number.isFinite(jumlah) &&
    jumlah > 0 &&
    detailForm.hargaBeli !== '' &&
    detailForm.hargaBeli !== null &&
    Number.isFinite(hargaBeli) &&
    hargaBeli >= 0
  )
})

const calcSubtotal = () => {
  const jumlah = Number(detailForm.jumlah) || 0
  const hargaBeli = Number(detailForm.hargaBeli) || 0
  return Math.round(jumlah * hargaBeli * 100) / 100
}

const fetchBarang = () => {
  axiosGet('/barang').then((response) => {
    if (response.status === 200) {
      barangItems.value = response.data.map((barang) => ({
        id: barang.id,
        nama: barang.nama,
        barcode: barang.barcode
      }))
    }
  })
}

const fetchSuppliers = async () => {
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

    supplierItems.value = suppliers.map((supplier) => ({
      supplierID: supplier.supplierID ?? supplier.supplierId ?? supplier.id,
      nama: supplier.nama
    }))
  } catch (error) {
    console.error(error)
    snackbar('Terjadi kesalahan saat mengambil daftar supplier', 'error')
  }
}

const filterBarang = () => {
  if (searchTerm.value.length < 3) {
    filteredBarang.value = []
    return
  }

  const search = searchTerm.value.toLowerCase()
  filteredBarang.value = barangItems.value.filter((barang) =>
    barang.nama.toLowerCase().includes(search)
  )
}

const onBarangSelected = (barang) => {
  detailForm.barangId = barang ? barang.id : null
  detailForm.namaBarang = barang ? barang.nama : ''
  detailForm.barcode = barang ? barang.barcode : ''
}

const addDetail = (closeDialog) => {
  if (!isDetailValid.value) return

  form.details.push({ ...detailForm })
  selectedBarang.value = null
  searchTerm.value = ''
  filteredBarang.value = []
  Object.assign(detailForm, newDetail())
  errors.details = false
  if (closeDialog) showBarangDialog.value = false
}

const removeDetail = (detail) => {
  const index = form.details.indexOf(detail)
  if (index !== -1) form.details.splice(index, 1)
}

const cancelForm = () => {
  router.replace({ path: '/retursupplierlist' })
}

const validateForm = () => {
  let isValid = true
  const errorMessages = []

  errors.tanggal = !form.tanggal
  if (errors.tanggal) {
    errorMessages.push('Tanggal harus diisi')
    isValid = false
  }

  errors.noReferensi = !form.noReferensi || form.noReferensi.trim() === ''
  if (errors.noReferensi) {
    errorMessages.push('No. Referensi harus diisi')
    isValid = false
  }

  errors.details = form.details.length === 0
  if (errors.details) {
    errorMessages.push('Minimal harus ada 1 barang')
    isValid = false
  }

  if (!isValid) {
    snackbar(errorMessages.join(', '), 'error')
  }

  return isValid
}

const createPayload = () => ({
  tanggal: form.tanggal,
  noReferensi: form.noReferensi,
  supplierId: form.supplierId,
  supplierNama: form.supplierNama,
  remark: form.remark || null,
  total: total.value,
  details: form.details.map((detail) => ({
    barangId: detail.barangId,
    namaBarang: detail.namaBarang,
    barcode: detail.barcode,
    jumlah: Number(detail.jumlah) || 0,
    hargaBeli: Number(detail.hargaBeli) || 0,
    subtotal: Number(detail.subtotal) || 0,
    batch: detail.batch || '',
    expired: detail.expired || '',
    alasan: detail.alasan || ''
  }))
})

const submitForm = () => {
  if (!validateForm()) return

  const payload = createPayload()
  submittedJson.value = JSON.stringify(payload, null, 2)
  snackbar('Data di submit', 'success')
  emit('submit', payload)
  axiosPost('/retur-barang', payload)
    .then((response) => {
      if (response.status === 201) {
        snackbar('Retur supplier berhasil disimpan', 'success')
        router.replace({ path: '/retursupplierlist' })
      } else {
        snackbar('Gagal menyimpan retur supplier', 'error')
      }
    })
    .catch((error) => {
      console.error(error)
      snackbar('Terjadi kesalahan saat menyimpan retur supplier', 'error')
    })
}

watch(searchTerm, filterBarang)
watch(
  () => detailForm.jumlah,
  () => {
    detailForm.subtotal = calcSubtotal()
  }
)
watch(
  () => detailForm.hargaBeli,
  () => {
    detailForm.subtotal = calcSubtotal()
  }
)

onMounted(() => {
  fetchBarang()
  fetchSuppliers()
})
</script>

<style scoped>
.result {
  overflow: auto;
  margin-top: 16px;
  padding: 16px;
  border-radius: 6px;
  background: #f1f5f9;
  font-family: monospace;
}
</style>
