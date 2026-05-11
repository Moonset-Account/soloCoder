<script setup lang="ts">
import type { LogisticsNode } from '~/types'

defineProps<{
  nodes: LogisticsNode[]
}>()
</script>

<template>
  <div v-if="nodes.length === 0" class="empty-state">
    <div class="empty-state-icon">📦</div>
    <p>暂无物流信息</p>
  </div>
  <div v-else class="timeline">
    <div
      v-for="(node, index) in [...nodes].reverse()"
      :key="node.id"
      class="timeline-item"
    >
      <div
        class="timeline-dot"
        :style="{ backgroundColor: NODE_TYPE[node.node_type]?.color || '#6b7280' }"
      ></div>
      <div class="timeline-content">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
          <span style="font-size: 1.25rem;">{{ NODE_TYPE[node.node_type]?.icon || '📍' }}</span>
          <span style="font-weight: 600; color: #1f2937;">
            {{ NODE_TYPE[node.node_type]?.label || node.node_type }}
          </span>
          <span v-if="index === 0" class="badge bg-blue-100 text-blue-800">最新</span>
        </div>
        <div style="color: #6b7280; font-size: 0.875rem; margin-bottom: 0.25rem;">
          📍 {{ node.location }}
        </div>
        <div style="color: #374151; font-size: 0.875rem;">
          {{ node.description }}
        </div>
        <div style="display: flex; align-items: center; gap: 1rem; margin-top: 0.5rem; font-size: 0.75rem; color: #9ca3af;">
          <span>🕐 {{ formatDateTime(node.occurred_at) }}</span>
          <span v-if="node.operator">👤 {{ node.operator }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
