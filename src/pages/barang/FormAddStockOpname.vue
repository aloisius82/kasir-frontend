<template>
  <VDialog v-model="showDialog" max-width="600">
    <VCard>
      <VCardTitle>Stock Opname</VCardTitle>
      <VCardText>
        <VForm ref="formStockOpname" @submit.prevent="onSubmitForm">
          <VAutocomplete
            ref="barangTxt"
            v-model="selectedBarang"
            v-model:search="searchTerm"
            :items="filteredItems"
            autofocus
            item-title="nama"
            label="Scan atau cari barang..."
            return-object
            :disabled="props.detail"
            clearable
            @keyup.enter.prevent="onKeyup"
            @update:focused="onFocused"
            @update:model-value="onUpdatedModelValue"
            class="mb-4"
            hide-details
            density="comfortable"
            variant="solo-filled"
          ></VAutocomplete>

          <VTextField v-model.number="Jumlah" label="Jumlah" type="number"></VTextField>
          <VTextField v-model.number="remark" label="Remark" type="text"></VTextField>
          <template v-if="props.detail">
            <VBtn class="ml-2" color="primary" @click="saveEdit">Save</VBtn>
            <VBtn class="ml-2" color="secondary" @click="closeForm">Cancel</VBtn>
          </template>
          <template v-else>
            <VBtn class="ml-2" color="primary" @click="addAndClose" :disabled="disabledFormBtn"
              >Add & close</VBtn
            >
            <VBtn class="ml-2" color="primary" @click="addAndNew" :disabled="disabledFormBtn"
              >Add & add new</VBtn
            >
            <VBtn class="ml-2" color="secondary" @click="closeForm">Cancel & close</VBtn>
          </template>
        </VForm>
      </VCardText>
    </VCard>
  </VDialog>
</template>
<script setup>
import { forEach } from 'lodash-es'
const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  stockOpnameID: {
    type: String,
    default: ''
  },
  detail: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['onAddItem', 'onEditItem'])

import { ref, watch } from 'vue'
import { useAppStore } from '@/stores/appStore'

const { axiosGet, axiosPost, axiosPut, snackbar } = useAppStore()

const showDialog = ref(false)
const nama = ref('')
const Jumlah = ref(0)
const remark = ref('')
const selectedBarang = ref(null)
const searchTerm = ref('')
const items = ref([])
const filteredItems = ref([])

const disabledFormBtn = computed(() => {
  console.log('disabledFormBtn computed:', !selectedBarang.value)
  return !selectedBarang.value
})

const onKeyup = () => {
  console.log('Enter key pressed')
  // Implement your logic here
}

const onFocused = (focused) => {
  console.log('Autocomplete focused:', focused)
  // Implement your logic here
}

const onUpdatedModelValue = (value) => {
  console.log('Autocomplete model value updated:', value)
  // Implement your logic here
}

const fetchItems = async () => {
  axiosGet('/barang').then((res) => {
    if (res.status == 200) {
      const a = []
      forEach(res.data, (b) => {
        a.push({ id: b.id, nama: b.nama, barcode: b.barcode })
      })
      items.value = a
    }
  })
}

const postDetailStockOpname = async (data, successCallback, errorCallback) => {
  axiosPost('/barang/stock-opname-add-detail', data).then((res) => {
    if (res.status == 200 || res.status == 201) {
      if (successCallback) {
        successCallback()
      }
    } else {
      if (errorCallback) {
        errorCallback()
      }
      throw new Error('Failed to post stock opname detail')
    }
  })
}

const filterItems = () => {
  if (searchTerm.value.length < 3) return []
  if (searchTerm.value) {
    filteredItems.value = items.value.filter((item) =>
      item.nama.toLowerCase().includes(searchTerm.value.toLowerCase())
    )
  } else {
    filteredItems.value = items.value
  }
}

const addAndClose = () => {
  console.log('addAndClose called')
  postDetailStockOpname(
    {
      stockOpnameId: parseInt(props.stockOpnameID),
      barangId: selectedBarang.value ? selectedBarang.value.id : '',
      countQty: parseInt(Jumlah.value) || 0,
      remark: remark.value
    },
    () => {
      console.log('Stock opname detail posted successfully, closing form')
      emit('onAddItem', {
        affterAction: 'close',
        nama: selectedBarang.value ? selectedBarang.value.nama : '',
        Jumlah: Jumlah.value,
        remark: remark.value
      })
    },
    () => {
      console.error('Failed to post stock opname detail')
      snackbar('Gagal menambahkan detail stock opname', 'error')
    }
  )
  // Implement your logic here
}

const addAndNew = () => {
  postDetailStockOpname(
    {
      stockOpnameId: parseInt(props.stockOpnameID),
      barangId: selectedBarang.value ? selectedBarang.value.id : '',
      countQty: parseInt(Jumlah.value) || 0,
      remark: remark.value
    },
    () => {
      console.log('Stock opname detail posted successfully, closing form')
      emit('onAddItem', {
        affterAction: null,
        nama: selectedBarang.value ? selectedBarang.value.nama : '',
        Jumlah: Jumlah.value,
        remark: remark.value
      })
      clearVar()
    },
    () => {
      console.error('Failed to post stock opname detail')
      snackbar('Gagal menambahkan detail stock opname', 'error')
    }
  )
  // Implement your logic here
}

const saveEdit = () => {
  axiosPut(`/barang/stock-opname-edit-detail/${props.detail.id}`, {
    id: props.detail.id,
    barangId: props.detail.barangId,
    stockOpnameId: props.detail.stockOpnameId,
    countQty: parseInt(Jumlah.value) || 0,
    remark: remark.value
  }).then((res) => {
    console.log(res)
    emit('onEditItem', { ...res.data })
  })
  console.log(props.detail)
}

const clearVar = () => {
  filterItems.value = []
  searchTerm.value = ''
  Jumlah.value = 0
  remark.value = ''
  selectedBarang.value = null
}

const closeForm = () => {
  console.log('closeForm called')
  emit('onAddItem', {
    affterAction: 'close'
  })
  // Implement your logic here
}

const onSubmitForm = () => {
  console.log('Form submitted with:', {
    nama: nama.value,
    Jumlah: Jumlah.value,
    remark: remark.value
  })
  // Implement your logic here
}

watch(
  () => props.show,
  (newVal) => {
    console.log('props.show changed:', newVal)
    showDialog.value = newVal
    if (newVal && props.detail == null) {
      clearVar()
    } else if (newVal && props.detail != null) {
      searchTerm.value = ''
      selectedBarang.value = items.value.find((item) => item.id === props.detail.barangId) || null
      Jumlah.value = props.detail.countQty || 0
      remark.value = props.detail.remark || ''
    }
  }
)

watch(searchTerm, () => {
  filterItems()
})

onMounted(() => {
  console.log('FormAddStockOpname mounted')
  fetchItems()
})
</script>
<style></style>
