<script setup lang="ts">
import { router } from '@inertiajs/vue3'
import { onMounted } from 'vue'

onMounted(() => {
  router.visit('/dashboard')
})
</script>

<template>
  <div class="loading-overlay">
    <div class="loading-spinner"></div>
  </div>
</template>
