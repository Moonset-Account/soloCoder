<script setup lang="ts">
import { router } from '@inertiajs/vue3'

const props = defineProps<{
  meta: {
    currentPage: number
    from: number
    lastPage: number
    links: { url: string | null; label: string; active: boolean }[]
    perPage: number
    to: number
    total: number
  }
  routeName: string
  filters?: Record<string, any>
}>()

const changePage = (page: number) => {
  router.get(route(props.routeName, { ...props.filters, page }))
}
</script>

<template>
  <div class="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4">
    <div class="text-sm text-gray-500">
      显示
      <span class="font-medium">{{ meta.from || 0 }}</span>
      到
      <span class="font-medium">{{ meta.to || 0 }}</span>
      条，共
      <span class="font-medium">{{ meta.total || 0 }}</span>
      条
    </div>
    
    <div class="flex items-center space-x-2">
      <button
        @click="changePage(meta.currentPage - 1)"
        :disabled="meta.currentPage <= 1"
        class="px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        上一页
      </button>
      
      <template v-for="link in meta.links" :key="link.label">
        <button
          v-if="link.url"
          @click="changePage(parseInt(link.label))"
          :class="[
            'px-3 py-2 text-sm rounded-lg border',
            link.active
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-700'
          ]"
        >
          {{ link.label }}
        </button>
        <span
          v-else
          class="px-3 py-2 text-sm text-gray-400"
        >
          {{ link.label }}
        </span>
      </template>
      
      <button
        @click="changePage(meta.currentPage + 1)"
        :disabled="meta.currentPage >= meta.lastPage"
        class="px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        下一页
      </button>
    </div>
  </div>
</template>
