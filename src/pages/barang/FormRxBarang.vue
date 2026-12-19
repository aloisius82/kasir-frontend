<template>
  <div class="d-flex justify-end mb-2">
    <VContainer fluid>
      <VCard>
        <VCardTitle>Form Penerimaan Barang</VCardTitle>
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
                <VTextField v-model.number="form.orderId" label="ID Order"></VTextField>
              </VCol>
              <VCol cols="12">
                <VTextField
                  v-model="form.pengirim"
                  label="Pengirim"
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
              <VCol cols="12">
                <VSelect v-model="form.termin" :items="terminOptions" label="Termin" required>
                </VSelect>
              </VCol>
            </VRow>
            <VRow v-if="form.termin > 0 || form.tanggalJatuhTempo">
              <VCol cols="12">
                <VTextField
                  v-model="form.tanggalJatuhTempo"
                  :readonly="form.termin === 0"
                  label="Tanggal Jatuh Tempo"
                  type="date"
                ></VTextField>
              </VCol>
            </VRow>
            <VDialog
              v-if="!form.id || form.id === 'new'"
              v-model="showBarangDialog"
              max-width="700"
            >
              <template #activator="{ props }">
                <VBtn color="primary" v-bind="props">Tambah Barang</VBtn>
              </template>
              <VCard>
                <VCardTitle>Form Barang</VCardTitle>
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
                    <VBtn
                      v-if="form.status === 'open'"
                      color="error"
                      size="small"
                      @click="removeDetail(item.raw)"
                    >
                      Hapus
                    </VBtn>
                  </template>
                  <template #tfoot>
                    <tfoot>
                      <tr class="font-weight-bold">
                        <td class="text-end" colspan="5">Total</td>
                        <td class="text-end">{{ total }}</td>
                        <td colspan="3"></td>
                      </tr>
                    </tfoot>
                  </template>
                </VDataTable>
              </VCol>
            </VRow>
            <VRow v-if="form.termin === 0 || isRecordLoaded">
              <VCol cols="12">
                <VSelect
                  v-model="form.metodePembayaran"
                  :items="metodePembayaranOptions"
                  label="Metode Pembayaran"
                >
                </VSelect>
              </VCol>
              <VCol cols="12">
                <VTextField
                  v-model="form.refPembayaran"
                  label="Referensi Pembayaran"
                  type="text"
                ></VTextField>
              </VCol>
              <VCol cols="12">
                <VTextField
                  v-model.number="form.jumlahPembayaran"
                  label="Jumlah Pembayaran"
                  min="0"
                  step="0.01"
                  type="number"
                  @update:model-value="amountEdited = true"
                >
                </VTextField>
              </VCol>
              <VCol cols="12">
                <VTextField
                  v-model="form.tanggalPembayaran"
                  label="Tanggal Pembayaran"
                  type="date"
                ></VTextField>
              </VCol>
              <VCol cols="12">
                <VSelect
                  :model-value="statusPembayaran"
                  :items="statusPembayaranOptions"
                  disabled
                  label="Status Pembayaran"
                >
                </VSelect>
              </VCol>
              <VCol cols="12">
                <VTextarea
                  v-model="form.remarkPembayaran"
                  label="Remark Pembayaran"
                  rows="3"
                ></VTextarea>
              </VCol>
            </VRow>
            <VRow>
              <VCol class="d-flex justify-end ga-2" cols="12">
                <VBtn type="button" variant="text" @click="cancelForm">Batal</VBtn>
                <VBtn color="primary" type="submit">Simpan Penerimaan</VBtn>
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

const { axiosGet, axiosPost, axiosPatch, snackbar, todayLocalDateString } = useAppStore()

const newDetail = () => ({
  penerimaanId: 1,
  namaBarang: '',
  barcode: '',
  barangId: 1,
  jumlah: 0,
  hargaBeli: 0,
  subtotal: 0,
  batch: '',
  expired: ''
})

const toDateInput = (value) => (value ? String(value).slice(0, 10) : null)

const headers = [
  { title: 'No.', key: 'no', sortable: false, width: '80px' },
  { title: 'Barang', key: 'namaBarang', width: '120px' },
  { title: 'Barcode', key: 'barcode', width: '120px' },
  { title: 'Jumlah', key: 'jumlah', align: 'center', width: '120px' },
  { title: 'Harga Beli', key: 'hargaBeli', align: 'end', width: '150px' },
  { title: 'Subtotal', key: 'subtotal', align: 'end', width: '150px' },
  { title: 'Batch', key: 'batch', width: '120px' },
  { title: 'Tanggal Kedaluwarsa', key: 'expired', width: '180px' },
  { title: 'Aksi', key: 'actions', sortable: false, align: 'center', width: '100px' }
]

const statusPembayaranOptions = ['Terhutang', 'Lunas', 'Partial']
const metodePembayaranOptions = ['Cash', 'Transfer', 'QRIS']
const terminOptions = [
  { title: 'COD', value: 0 },
  { title: 'Termin 7 hari', value: 7 },
  { title: 'Termin 30 hari', value: 30 }
]

const barangItems = ref([])
const filteredBarang = ref([])
const supplierItems = ref([])
const selectedBarang = ref(null)
const searchTerm = ref('')
const showBarangDialog = ref(false)
const detailForm = reactive(newDetail())
const submittedJson = ref('')
const initialPayload = ref(null)
const errors = reactive({
  tanggal: false,
  noReferensi: false,
  pengirim: false,
  details: false
})
const formRef = ref(null)
const isLoadingRecord = ref(false)
const isRecordLoaded = ref(false)
const amountEdited = ref(false)
const form = reactive({
  id: null,
  status: 'open',
  tanggal: todayLocalDateString,
  noReferensi: '',
  orderId: null,
  pengirim: '',
  remark: '',
  metodePembayaran: null,
  tanggalJatuhTempo: null,
  termin: 0,
  supplierId: null,
  supplierNama: null,
  refPembayaran: null,
  jumlahPembayaran: null,
  tanggalPembayaran: null,
  remarkPembayaran: null,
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

watch(
  total,
  (value) => {
    if (!amountEdited.value) form.jumlahPembayaran = value
  },
  { immediate: true }
)

const statusPembayaran = computed(() => {
  const termin = Number(form.termin) || 0

  if (termin > 0) return 'Terhutang'

  const pembayaran = Number(form.jumlahPembayaran) || 0
  return pembayaran >= total.value ? 'Lunas' : 'Partial'
})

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

const calculateTanggalJatuhTempo = (tanggal, hari) => {
  if (!tanggal || hari == null) return null

  const [year, month, day] = tanggal.split('-').map(Number)
  const dueDate = new Date(year, month - 1, day + Number(hari))
  const dueYear = dueDate.getFullYear()
  const dueMonth = String(dueDate.getMonth() + 1).padStart(2, '0')
  const dueDay = String(dueDate.getDate()).padStart(2, '0')

  return `${dueYear}-${dueMonth}-${dueDay}`
}

const normalizeTernin = (value) => {
  if (value === 'COD') return 0
  if (value == null || value === '') return null

  const formattedValue = String(value)
    .trim()
    .match(/^temin\s+(0|7|30)hari$/i)
  if (formattedValue) return Number(formattedValue[1])

  const numericValue = Number(value)
  return [0, 7, 30].includes(numericValue) ? numericValue : null
}

const formatTermin = (value) => {
  const termin = normalizeTernin(value)
  return termin == null ? null : `termin ${termin} hari`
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
  console.log('Adding detail:', detailForm)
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
  router.replace({ path: '/rxbaranglist' })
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

  errors.pengirim = !form.pengirim || form.pengirim.trim() === ''
  if (errors.pengirim) {
    errorMessages.push('Pengirim harus diisi')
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

const createPayload = () => {
  const pembayaran =
    form.termin === 0 || isRecordLoaded.value ? Number(form.jumlahPembayaran) || 0 : 0

  return {
    ...form,
    total: total.value,
    status: pembayaran >= total.value ? 'close' : 'open',
    refPembayaran: form.refPembayaran || null,
    pembayaran,
    tanggalPembayaran: form.tanggalPembayaran || null,
    statusPembayaran: statusPembayaran.value,
    remarkPembayaran: form.remarkPembayaran || null,
    details: form.details.map((detail) => ({ ...detail }))
  }
}

const getChangedPayload = (payload) => {
  if (!initialPayload.value) return payload

  return Object.fromEntries(
    Object.entries(payload).filter(([key, value]) => {
      if (key === 'id') return false
      return JSON.stringify(value) !== JSON.stringify(initialPayload.value[key])
    })
  )
}

const submitForm = () => {
  if (!validateForm()) return

  if (form.id && form.id !== 'new') {
    const payload = getChangedPayload(createPayload())
    if (Object.keys(payload).length === 0) {
      snackbar('Tidak ada perubahan data', 'info')
      return
    }

    submittedJson.value = JSON.stringify(payload, null, 2)
    snackbar('Data di submit', 'success')
    emit('submit', payload)
    axiosPatch(`/penerimaan-barang/${form.id}`, payload)
      .then((response) => {
        if (response.status === 200) {
          snackbar('Penerimaan berhasil diperbarui', 'success')
          router.replace({ path: '/rxbaranglist' })
        } else {
          snackbar('Gagal memperbarui penerimaan', 'error')
        }
      })
      .catch((error) => {
        console.error(error)
        snackbar('Terjadi kesalahan saat memperbarui penerimaan', 'error')
      })
    return
  }

  const payload = {
    ...createPayload(),
    termin: formatTermin(form.termin)
  }
  submittedJson.value = JSON.stringify(payload, null, 2)
  snackbar('Data di submit', 'success')
  emit('submit', payload)
  axiosPost('/penerimaan-barang', payload)
    .then((response) => {
      if (response.status === 201) {
        snackbar('Penerimaan berhasil disimpan', 'success')
        router.replace({ path: '/rxbaranglist' })
      } else {
        snackbar('Gagal menyimpan penerimaan', 'error')
      }
    })
    .catch((error) => {
      console.error(error)
      snackbar('Terjadi kesalahan saat menyimpan penerimaan', 'error')
    })
}

watch(searchTerm, filterBarang)
watch(
  [() => form.tanggal, () => form.termin],
  ([tanggal, hari]) => {
    if (!isLoadingRecord.value) {
      form.tanggalJatuhTempo = calculateTanggalJatuhTempo(tanggal, hari)
    }
  },
  { flush: 'sync' }
)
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
  const id = router.currentRoute.value.query.id || null
  form.id = id
  console.log(id, form)
  if (id && id !== 'new') {
    axiosGet(`/penerimaan-barang/${id}`)
      .then((response) => {
        if (response.status === 200) {
          const data = response.data
          isLoadingRecord.value = true
          amountEdited.value = true
          Object.assign(form, {
            id: data.id,
            status: data.status,
            tanggal: toDateInput(data.tanggal),
            noReferensi: data.noReferensi ?? '',
            orderId: data.orderId ?? null,
            pengirim: data.pengirim ?? '',
            supplierId: data.supplierID ?? data.supplierId ?? null,
            supplierNama: data.supplierNama ?? data.supplier?.nama ?? null,
            remark: data.remark ?? '',
            metodePembayaran: data.metodePembayaran ?? null,
            termin: normalizeTernin(data.termin),
            tanggalJatuhTempo: toDateInput(data.tanggalJatuhTempo),
            refPembayaran: data.refPembayaran ?? null,
            jumlahPembayaran: data.pembayaran == null ? null : Number(data.pembayaran),
            tanggalPembayaran: toDateInput(data.tanggalPembayaran),
            remarkPembayaran: data.remarkPembayaran ?? null
          })
          if (form.termin === 0) {
            form.tanggalJatuhTempo = form.tanggal
          }
          isLoadingRecord.value = false
          form.details = (data.detailPenerimaan || []).map((detail) => ({
            ...detail,
            hargaBeli: Number(detail.hargaBeli),
            subtotal: Number(detail.subtotal),
            expired: toDateInput(detail.expired),
            namaBarang: detail.barang?.nama ?? '',
            barcode: detail.barang?.barcode ?? ''
          }))
          initialPayload.value = { ...createPayload(), status: data.status ?? null }
          isRecordLoaded.value = true
        } else {
          snackbar('Gagal mengambil data penerimaan', 'error')
        }
      })
      .catch((error) => {
        console.error(error)
        snackbar('Terjadi kesalahan saat mengambil data penerimaan', 'error')
      })
  }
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
