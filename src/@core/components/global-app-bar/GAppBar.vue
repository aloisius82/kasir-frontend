<template>
  <VAppBar :title="getPageTitle" color="appbar-background" elevation="15" height="62">
    <template #prepend>
      <VBtn
        v-if="route.path !== '/'"
        :icon="mdiArrowLeft"
        aria-label="Kembali"
        title="Kembali"
        variant="text"
        @click="goBack"
      />
    </template>
    <GAppBarMenuRight />
  </VAppBar>
</template>

<script setup>
import { mdiArrowLeft } from '@mdi/js'
import { useRoute, useRouter } from 'vue-router'

const { getPageTitle } = useAppStore()
const route = useRoute()
const router = useRouter()

function goBack() {
  if (window.history.state?.back) {
    router.back()
    return
  }

  router.push('/')
}
</script>
