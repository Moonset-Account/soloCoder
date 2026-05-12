<template>
  <div>
    <div class="card">
      <h2 class="card-title">📋 审计日志</h2>

      <div class="filter-bar">
        <div class="filter-item">
          <select v-model="filters.action" class="form-select" @change="loadLogs">
            <option value="">全部操作</option>
            <option value="update">更新记录</option>
            <option value="verify">审核通过</option>
          </select>
        </div>
        <div class="filter-item">
          <input 
            v-model="filters.search" 
            class="form-input" 
            placeholder="搜索运单号/操作人..."
            @keyup.enter="loadLogs"
          />
        </div>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="logs.length === 0" class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-title">暂无审计日志</div>
      </div>

      <div v-else class="table-wrapper">
        <table class="table">
          <thead>
            <tr>
              <th>时间</th>
              <th>运单ID</th>
              <th>操作类型</th>
              <th>操作人</th>
              <th>角色</th>
              <th>变更字段</th>
              <th>旧值</th>
              <th>新值</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.id">
              <td class="text-sm text-gray-500">{{ formatDate(log.created_at) }}</td>
              <td>{{ log.shipment_id }}</td>
              <td>
                <span :class="log.action === 'verify' ? 'badge badge-success' : 'badge badge-info'">
                  {{ log.action === 'verify' ? '审核通过' : '更新记录' }}
                </span>
              </td>
              <td>{{ log.operator }}</td>
              <td>{{ log.operator_role }}</td>
              <td><strong>{{ log.field_changed }}</strong></td>
              <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ log.old_value || '-' }}
              </td>
              <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ log.new_value || '-' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { error } = useToast()

const loading = ref(false)
const logs = ref<any[]>([])

const filters = ref({
  action: '',
  search: '',
})

const loadLogs = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams(filters.value)
    const res: any = await $fetch(`/api/audit-logs?${params}`)
    logs.value = res.data
  } catch (e) {
    error('加载数据失败')
  } finally {
    loading.value = false
  }
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(() => {
  loadLogs()
})
</script>
