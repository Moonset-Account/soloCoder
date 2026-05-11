<script setup lang="ts">
const authStore = useAuthStore()

onMounted(() => {
  authStore.loadFromLocalStorage()
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
