<script setup lang="ts">
const { toasts, removeToast } = useNotification()
</script>

<template>
  <div v-if="toasts.length > 0" class="toast-container">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      :class="['toast', `toast-${toast.type}`]"
    >
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem;">
        <span>{{ toast.message }}</span>
        <button
          style="background: transparent; border: none; color: white; cursor: pointer; font-size: 1.25rem; line-height: 1;"
          @click="removeToast(toast.id)"
        >
          ×
        </button>
      </div>
    </div>
  </div>
</template>
