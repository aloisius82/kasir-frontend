<template>
  <VContainer fluid>
    <VRow class="mb-4">
      <VCol cols="12" sm="4">
        <VCard>
          <VCardText>
            <div class="text-body-2 text-medium-emphasis">Total Tagihan Belum Lunas</div>
            <div class="text-h5 font-weight-bold">
              {{ formatCurrency(summary.totalTagihan) }}
            </div>
            <div class="text-body-2">{{ summary.jumlahTagihan }} tagihan</div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" sm="4">
        <VCard>
          <VCardText>
            <div class="text-body-2 text-medium-emphasis">Jatuh Tempo</div>
            <div class="text-h5 font-weight-bold text-error">
              {{ formatCurrency(summary.totalJatuhTempo) }}
            </div>
            <div class="text-body-2">{{ summary.jumlahJatuhTempo }} tagihan lewat jatuh tempo</div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" sm="4">
        <VCard>
          <VCardText>
            <div class="text-body-2 text-medium-emphasis">Sudah Lunas</div>
            <div class="text-h5 font-weight-bold text-success">
              {{ formatCurrency(summary.totalLunas) }}
            </div>
            <div class="text-body-2">{{ summary.jumlahLunas }} penerimaan</div>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>

    <VCard>
      <VCardTitle class="d-flex align-center justify-space-between flex-wrap ga-2">
        <span>Daftar Tagihan</span>
        <VBtnToggle v-model="activeFilter" density="compact" divided variant="outlined">
          <VBtn v-for="option in filterOptions" :key="option.value" :value="option.value">
            {{ option.title }}
          </VBtn>
        </VBtnToggle>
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
              item-value="supplierID"
              label="Supplier"
            />
          </VCol>
          <VCol cols="12" md="4">
            <VTextField
              v-model="startDate"
              density="compact"
              hide-details
              label="Dari Tanggal"
              type="date"
            />
          </VCol>
          <VCol cols="12" md="4">
            <VTextField
              v-model="endDate"
              density="compact"
              hide-details
              label="Sampai Tanggal"
              type="date"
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
          label="Cari tagihan (no. referensi, supplier, pengirim)"
        />
        <VDataTable
          :headers="headers"
          :items="filteredItems"
          :items-per-page="10"
          :loading="isLoading"
          :no-data-text="isLoading ? 'Memuat data...' : 'Tidak ada tagihan'"
          item-value="id"
        >
          <template #item.tanggal="{ item }">
            {{ formatDate(item.raw.tanggal) }}
          </template>
          <template #item.noReferensi="{ item }">
            {{ item.raw.noReferensi || '-' }}
          </template>
          <template #item.supplier="{ item }">
            {{ item.raw.supplier?.nama || item.raw.pengirim || '-' }}
          </template>
          <template #item.tanggalJatuhTempo="{ item }">
            <span :class="{ 'text-error': isOverdue(item.raw) }">
              {{ formatDate(item.raw.tanggalJatuhTempo) }}
            </span>
          </template>
          <template #item.total="{ item }">
            {{ formatCurrency(item.raw.total) }}
          </template>
          <template #item.totalDibayar="{ item }">
            {{ formatCurrency(item.raw.totalDibayar) }}
          </template>
          <template #item.sisaTagihan="{ item }">
            <span class="font-weight-bold">{{ formatCurrency(item.raw.sisaTagihan) }}</span>
          </template>
          <template #item.statusPembayaran="{ item }">
            <VChip :color="statusColor(item.raw)" size="small">
              {{ statusLabel(item.raw) }}
            </VChip>
          </template>
          <template #item.actions="{ item }">
            <div class="d-flex ga-1 justify-end">
              <VBtn
                :icon="mdiIcon.mdiFileDocumentEdit"
                :to="{ path: '/formrxbarang', query: { id: item.raw.id } }"
                aria-label="Buka penerimaan"
                size="small"
                title="Buka penerimaan"
                variant="text"
              />
              <VBtn
                :icon="mdiIcon.mdiHistory"
                aria-label="Riwayat pembayaran"
                size="small"
                title="Riwayat pembayaran"
                variant="text"
                @click="openRiwayat(item.raw)"
              />
              <VBtn
                v-if="canBePaid(item.raw)"
                :icon="mdiIcon.mdiCashPlus"
                aria-label="Bayar tagihan"
                color="primary"
                size="small"
                title="Bayar tagihan"
                variant="tonal"
                @click="openBayar(item.raw)"
              />
            </div>
          </template>
        </VDataTable>
      </VCardText>
    </VCard>

    <VDialog v-model="showBayarDialog" max-width="520">
      <VCard v-if="selected">
        <VCardTitle class="d-flex align-center justify-space-between">
          <span>Pembayaran Tagihan</span>
          <VBtn
            :icon="mdiIcon.mdiClose"
            size="small"
            variant="text"
            @click="showBayarDialog = false"
          />
        </VCardTitle>
        <VCardText>
          <div class="mb-2 text-body-2">
            {{ selected.supplier?.nama || selected.pengirim || '-' }} ·
            {{ selected.noReferensi || '-' }}
          </div>
          <VTable density="compact">
            <tbody>
              <tr>
                <td>Total</td>
                <td class="text-end">{{ formatCurrency(selected.total) }}</td>
              </tr>
              <tr>
                <td>Sudah Dibayar</td>
                <td class="text-end">{{ formatCurrency(selected.totalDibayar) }}</td>
              </tr>
              <tr class="font-weight-bold">
                <td>Sisa Tagihan</td>
                <td class="text-end">{{ formatCurrency(selected.sisaTagihan) }}</td>
              </tr>
            </tbody>
          </VTable>
          <VDivider class="my-4" />
          <VForm ref="bayarFormRef" @submit.prevent="submitPembayaran">
            <VTextField
              v-model.number="pembayaranForm.jumlah"
              :rules="[rules.required, rules.positive, rules.maxSisa]"
              class="mb-2"
              label="Jumlah Pembayaran"
              prefix="Rp"
              required
              step="0.01"
              type="number"
            />
            <VTextField
              v-model="pembayaranForm.tanggal"
              :rules="[rules.required]"
              class="mb-2"
              label="Tanggal Pembayaran"
              required
              type="date"
            />
            <VSelect
              v-model="pembayaranForm.metode"
              :items="metodeOptions"
              class="mb-2"
              label="Metode Pembayaran"
            />
            <VTextField
              v-model="pembayaranForm.refPembayaran"
              class="mb-2"
              label="Referensi Pembayaran"
            />
            <VTextField v-model="pembayaranForm.namaPembayar" class="mb-2" label="Nama Pembayar" />
            <VTextarea v-model="pembayaranForm.remark" label="Keterangan" rows="2" />
          </VForm>
        </VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn variant="text" @click="showBayarDialog = false">Batal</VBtn>
          <VBtn :loading="isSaving" color="primary" @click="submitPembayaran"
            >Simpan Pembayaran</VBtn
          >
        </VCardActions>
      </VCard>
    </VDialog>

    <VDialog v-model="showRiwayatDialog" max-width="760">
      <VCard v-if="selected">
        <VCardTitle class="d-flex align-center justify-space-between">
          <span>Riwayat Pembayaran</span>
          <VBtn
            :icon="mdiIcon.mdiClose"
            size="small"
            variant="text"
            @click="showRiwayatDialog = false"
          />
        </VCardTitle>
        <VCardSubtitle>
          {{ selected.supplier?.nama || selected.pengirim || '-' }} ·
          {{ selected.noReferensi || '-' }} · Sisa
          {{ formatCurrency(selected.sisaTagihan) }}
        </VCardSubtitle>
        <VCardText>
          <VDataTable
            :headers="riwayatHeaders"
            :items="selected.pembayaranList || []"
            :items-per-page="-1"
            density="compact"
            item-value="id"
            no-data-text="Belum ada pembayaran."
          >
            <template #item.tanggal="{ item }">
              {{ formatDate(item.raw.tanggal) }}
            </template>
            <template #item.jumlah="{ item }">
              {{ formatCurrency(item.raw.jumlah) }}
            </template>
            <template #item.metode="{ item }">
              {{ item.raw.metode || '-' }}
            </template>
            <template #item.refPembayaran="{ item }">
              {{ item.raw.refPembayaran || '-' }}
            </template>
            <template #item.namaPembayar="{ item }">
              {{ item.raw.namaPembayar || '-' }}
            </template>
            <template #item.remark="{ item }">
              {{ item.raw.remark || '-' }}
            </template>
            <template #item.actions="{ item }">
              <VBtn
                :disabled="selected.status === 'cancel'"
                :icon="mdiIcon.mdiDelete"
                color="error"
                size="x-small"
                variant="text"
                @click="askDeletePembayaran(item.raw)"
              />
            </template>
            <template v-if="(selected.pembayaranList || []).length" #bottom>
              <VDivider />
              <div class="d-flex justify-end pa-2 font-weight-bold">
                Total Dibayar: {{ formatCurrency(selected.totalDibayar) }}
              </div>
            </template>
          </VDataTable>
        </VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn
            v-if="canBePaid(selected)"
            color="primary"
            variant="tonal"
            @click="openBayar(selected)"
          >
            Tambah Pembayaran
          </VBtn>
          <VBtn variant="text" @click="showRiwayatDialog = false">Tutup</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>

    <VDialog v-model="showDeleteDialog" max-width="420">
      <VCard>
        <VCardTitle>Hapus Pembayaran?</VCardTitle>
        <VCardText>
          Pembayaran
          {{ pendingDelete ? formatCurrency(pendingDelete.jumlah) : '' }} pada
          {{ selected?.noReferensi || '-' }} akan dihapus dan sisa tagihan akan bertambah.
        </VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn variant="text" @click="showDeleteDialog = false">Batal</VBtn>
          <VBtn :loading="isDeleting" color="error" @click="deletePembayaran">Hapus</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </VContainer>
</template>

<script setup>
import * as mdiIcon from '@mdi/js'
import { VDataTable } from 'vuetify/labs/VDataTable'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()

const items = ref([])
const supplierItems = ref([])
const isLoading = ref(false)
const search = ref('')
const supplierFilter = ref(queryValue(route.query.supplier))
const barangFilter = ref(queryValue(route.query.barang))
const startDate = ref(queryValue(route.query.startdate))
const endDate = ref(queryValue(route.query.enddate))
const initialFilter = queryValue(route.query.filter)
const activeFilter = ref(
  ['unpaid', 'overdue', 'paid', 'all'].includes(initialFilter) ? initialFilter : 'unpaid'
)
const showBayarDialog = ref(false)
const showRiwayatDialog = ref(false)
const showDeleteDialog = ref(false)
const selected = ref(null)
const pendingDelete = ref(null)
const isSaving = ref(false)
const isDeleting = ref(false)
const bayarFormRef = ref(null)

const filterOptions = [
  { title: 'Belum Lunas', value: 'unpaid' },
  { title: 'Jatuh Tempo', value: 'overdue' },
  { title: 'Lunas', value: 'paid' },
  { title: 'Semua', value: 'all' }
]

const headers = [
  { title: 'Tanggal', key: 'tanggal', sortable: true },
  { title: 'No. Ref', key: 'noReferensi', sortable: true },
  { title: 'Supplier / Pengirim', key: 'supplier', sortable: true },
  { title: 'Jatuh Tempo', key: 'tanggalJatuhTempo', sortable: true },
  { title: 'Total', key: 'total', sortable: true, align: 'end' },
  { title: 'Dibayar', key: 'totalDibayar', sortable: true, align: 'end' },
  { title: 'Sisa', key: 'sisaTagihan', sortable: true, align: 'end' },
  { title: 'Status', key: 'statusPembayaran', sortable: true, align: 'center' },
  { title: '', key: 'actions', sortable: false, align: 'end' }
]

const riwayatHeaders = [
  { title: 'Tanggal', key: 'tanggal' },
  { title: 'Jumlah', key: 'jumlah', align: 'end' },
  { title: 'Metode', key: 'metode' },
  { title: 'Ref', key: 'refPembayaran' },
  { title: 'Pembayar', key: 'namaPembayar' },
  { title: 'Keterangan', key: 'remark' },
  { title: '', key: 'actions', align: 'end' }
]

const metodeOptions = ['Tunai', 'Transfer', 'Kartu Debit', 'Kartu Kredit', 'Cek', 'Lainnya']

const pembayaranForm = ref({
  jumlah: null,
  tanggal: appStore.todayLocalDateString,
  metode: 'Tunai',
  refPembayaran: '',
  namaPembayar: '',
  remark: ''
})

const rules = {
  required: (v) => !!v || 'Wajib diisi',
  positive: (v) => (v && v > 0) || 'Jumlah harus lebih dari 0',
  maxSisa: (v) => (v && v <= (selected.value?.sisaTagihan || 0)) || 'Jumlah melebihi sisa tagihan'
}

const filteredItems = computed(() => {
  let result = items.value

  if (supplierFilter.value) {
    result = result.filter((item) => {
      const supplierId =
        item.supplier?.supplierID ??
        item.supplier?.supplierId ??
        item.supplier?.id ??
        item.supplierId ??
        item.supplierID
      return supplierId != null && String(supplierId) === supplierFilter.value
    })
  }

  if (barangFilter.value) {
    result = result.filter((item) =>
      (item.detailPenerimaan || item.details || []).some((detail) => {
        const barangId = detail.barangId ?? detail.barangID ?? detail.barang?.id
        return barangId != null && String(barangId) === barangFilter.value
      })
    )
  }

  if (startDate.value || endDate.value) {
    result = result.filter((item) => {
      const tanggal = item.tanggal ? String(item.tanggal).slice(0, 10) : ''
      return (
        tanggal &&
        (!startDate.value || tanggal >= startDate.value) &&
        (!endDate.value || tanggal <= endDate.value)
      )
    })
  }

  if (activeFilter.value === 'unpaid') {
    result = result.filter((i) => i.statusPembayaran !== 'Lunas' && i.status !== 'cancel')
  } else if (activeFilter.value === 'overdue') {
    result = result.filter(
      (i) => isOverdue(i) && i.statusPembayaran !== 'Lunas' && i.status !== 'cancel'
    )
  } else if (activeFilter.value === 'paid') {
    result = result.filter((i) => i.statusPembayaran === 'Lunas')
  }

  if (search.value) {
    const q = search.value.toLowerCase()
    result = result.filter((i) =>
      [i.noReferensi, i.supplier?.nama, i.pengirim].some((v) => v && v.toLowerCase().includes(q))
    )
  }

  return result
})

function queryValue(value) {
  const queryValue = Array.isArray(value) ? value[0] : value
  return queryValue == null ? '' : String(queryValue)
}

watch(
  () => [
    route.query.supplier,
    route.query.barang,
    route.query.startdate,
    route.query.enddate,
    route.query.filter
  ],
  ([supplier, barang, startdate, enddate, filter]) => {
    supplierFilter.value = queryValue(supplier)
    barangFilter.value = queryValue(barang)
    startDate.value = queryValue(startdate)
    endDate.value = queryValue(enddate)
    const filterValue = queryValue(filter)
    activeFilter.value = ['unpaid', 'overdue', 'paid', 'all'].includes(filterValue)
      ? filterValue
      : 'unpaid'
  }
)

watch([supplierFilter, barangFilter, startDate, endDate, activeFilter], () => {
  const query = { ...route.query }
  if (supplierFilter.value) query.supplier = supplierFilter.value
  else delete query.supplier
  if (barangFilter.value) query.barang = barangFilter.value
  else delete query.barang
  if (startDate.value) query.startdate = startDate.value
  else delete query.startdate
  if (endDate.value) query.enddate = endDate.value
  else delete query.enddate
  if (activeFilter.value !== 'unpaid') query.filter = activeFilter.value
  else delete query.filter
  router.replace({ query })
})

const summary = computed(() => {
  const unpaid = items.value.filter((i) => i.statusPembayaran !== 'Lunas' && i.status !== 'cancel')
  const overdue = unpaid.filter((i) => isOverdue(i))
  const lunas = items.value.filter((i) => i.statusPembayaran === 'Lunas')

  return {
    totalTagihan: unpaid.reduce((s, i) => {
      if (isNaN(i.sisaTagihan)) return s
      return s + (parseFloat(i.sisaTagihan) || 0)
    }, 0),
    jumlahTagihan: unpaid.length,
    totalJatuhTempo: overdue.reduce((s, i) => {
      if (isNaN(i.sisaTagihan)) return s
      return s + (parseFloat(i.sisaTagihan) || 0)
    }, 0),
    jumlahJatuhTempo: overdue.length,
    totalLunas: lunas.reduce((s, i) => {
      if (isNaN(i.total)) return s
      return s + (parseFloat(i.total) || 0)
    }, 0),
    jumlahLunas: lunas.length
  }
})

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(value || 0)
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

function isOverdue(item) {
  if (!item.tanggalJatuhTempo || item.statusPembayaran === 'Lunas') return false
  const today = new Date(appStore.todayLocalDateString)
  const due = new Date(item.tanggalJatuhTempo)
  return due < today
}

function statusLabel(item) {
  if (item.status === 'cancel') return 'Dibatalkan'
  if (isOverdue(item)) return 'Jatuh Tempo'
  return item.statusPembayaran || 'Belum Bayar'
}

function statusColor(item) {
  if (item.status === 'cancel') return 'grey'
  if (isOverdue(item)) return 'error'
  if (item.statusPembayaran === 'Lunas') return 'success'
  if (item.statusPembayaran === 'Partial') return 'warning'
  return 'default'
}

function canBePaid(item) {
  return (
    item &&
    item.status !== 'cancel' &&
    item.statusPembayaran !== 'Lunas' &&
    (item.sisaTagihan || 0) > 0
  )
}

async function loadData() {
  isLoading.value = true
  try {
    const response = await appStore.axiosGet('/penerimaan-barang')
    if (response.status === 200 && Array.isArray(response.data)) {
      items.value = response.data
    } else {
      appStore.snackbar('Gagal memuat data tagihan', 'error')
    }
  } catch (e) {
    appStore.snackbar('Gagal memuat data tagihan', 'error')
  } finally {
    isLoading.value = false
  }
}

async function loadSuppliers() {
  try {
    const response = await appStore.axiosGet('/supplier')
    if (response.status !== 200) {
      appStore.snackbar('Gagal mengambil daftar supplier', 'error')
      return
    }

    const suppliers = Array.isArray(response.data) ? response.data : response.data?.data
    if (!Array.isArray(suppliers)) {
      throw new Error('Invalid supplier list response')
    }

    supplierItems.value = suppliers
      .map((supplier) => ({
        supplierID: supplier.supplierID ?? supplier.supplierId ?? supplier.id,
        nama: supplier.nama
      }))
      .filter((supplier) => supplier.supplierID != null)
      .map((supplier) => ({ ...supplier, supplierID: String(supplier.supplierID) }))
  } catch (e) {
    appStore.snackbar('Gagal mengambil daftar supplier', 'error')
  }
}

function resetPembayaranForm() {
  pembayaranForm.value = {
    jumlah: null,
    tanggal: appStore.todayLocalDateString,
    metode: 'Tunai',
    refPembayaran: '',
    namaPembayar: '',
    remark: ''
  }
}

function openBayar(item) {
  selected.value = item
  resetPembayaranForm()
  showRiwayatDialog.value = false
  showBayarDialog.value = true
}

function openRiwayat(item) {
  selected.value = item
  showRiwayatDialog.value = true
}

async function submitPembayaran() {
  if (bayarFormRef.value) {
    const { valid } = await bayarFormRef.value.validate()
    if (!valid) return
  }

  isSaving.value = true
  try {
    const response = await appStore.axiosPost(
      `/penerimaan-barang/${selected.value.id}/pembayaran`,
      {
        jumlah: Number(pembayaranForm.value.jumlah),
        tanggal: pembayaranForm.value.tanggal,
        metode: pembayaranForm.value.metode,
        refPembayaran: pembayaranForm.value.refPembayaran || null,
        namaPembayar: pembayaranForm.value.namaPembayar || null,
        remark: pembayaranForm.value.remark || null
      }
    )
    if (response.status !== 200 && response.status !== 201) {
      appStore.snackbar('Gagal menyimpan pembayaran', 'error')
      return
    }
    const updated = response.data
    const idx = items.value.findIndex((i) => i.id === selected.value.id)
    if (idx >= 0) items.value[idx] = updated
    selected.value = updated
    showBayarDialog.value = false
    appStore.snackbar('Pembayaran berhasil disimpan', 'success')
  } catch (e) {
    appStore.snackbar(e?.response?.data?.message || 'Gagal menyimpan pembayaran', 'error')
  } finally {
    isSaving.value = false
  }
}

function askDeletePembayaran(pembayaran) {
  pendingDelete.value = pembayaran
  showDeleteDialog.value = true
}

async function deletePembayaran() {
  if (!pendingDelete.value || !selected.value) return
  isDeleting.value = true
  try {
    const response = await appStore.axiosDelete(
      `/penerimaan-barang/${selected.value.id}/pembayaran/${pendingDelete.value.id}`
    )
    if (response.status !== 200) {
      appStore.snackbar('Gagal menghapus pembayaran', 'error')
      return
    }
    const updated = response.data
    const idx = items.value.findIndex((i) => i.id === selected.value.id)
    if (idx >= 0) items.value[idx] = updated
    selected.value = updated
    showDeleteDialog.value = false
    pendingDelete.value = null
    appStore.snackbar('Pembayaran berhasil dihapus', 'success')
  } catch (e) {
    appStore.snackbar('Gagal menghapus pembayaran', 'error')
  } finally {
    isDeleting.value = false
  }
}

onMounted(() => {
  loadData()
  loadSuppliers()
})
</script>
