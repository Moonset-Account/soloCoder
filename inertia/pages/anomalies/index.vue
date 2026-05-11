<script setup lang="ts">
import { Head, useForm, router } from '@inertiajs/vue3'
import { ref } from 'vue'
import Layout from '../shared/Layout.vue'
import StatsCard from '../shared/StatsCard.vue'
import Pagination from '../shared/Pagination.vue'

const props = defineProps<{
  anomalies: {
    data: {
      id: number
      code: string
      type: string
      severity: string
      status: string
      description: string
      metadata: Record<string, any> | null
      resolved_by: string | null
      resolution_notes: string | null
      resolved_at: string | null
      created_at: string
    }[]
    meta: any
  }
  stats: {
    total: { total: number }
    open: { total: number }
    investigating: { total: number }
    critical: { total: number }
  }
  filters: {
    search: string
    status: string
    type: string
    severity: string
    page: number
    limit: number
  }
  canResolve: boolean
}>()

const selectedAnomaly = ref<typeof props.anomalies.data[0] | null>(null)
const showResolveModal = ref(false)

const resolveForm = useForm({
  notes: '',
  action: 'resolve',
})

const typeLabels: Record<string, string> = {
  unusual_device_count: '异常设备数量',
  rapid_activations: '快速激活',
  geographic_anomaly: '地理位置异常',
  tampering_attempt: '篡改尝试',
  expired_activation: '过期激活',
  other: '其他',
}

const severityLabels: Record<string, string> = {
  low: '低',
  medium: '中',
  high: '高',
  critical: '严重',
}

const statusLabels: Record<string, string> = {
  open: '待处理',
  investigating: '调查中',
  resolved: '已解决',
  ignored: '已忽略',
}

const severityClass = (severity: string) => {
  switch (severity) {
    case 'low': return 'badge-info'
    case 'medium': return 'badge-warning'
    case 'high': return 'badge-danger'
    case 'critical': return 'badge-danger'
    default: return 'badge-secondary'
  }
}

const statusClass = (status: string) => {
  switch (status) {
    case 'open': return 'badge-warning'
    case 'investigating': return 'badge-info'
    case 'resolved': return 'badge-success'
    case 'ignored': return 'badge-secondary'
    default: return 'badge-secondary'
  }
}

const formatDate = (date: string | null) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN')
}

const formatDateTime = (date: string | null) => {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

const selectAnomaly = (anomaly: typeof props.anomalies.data[0]) => {
  selectedAnomaly.value = anomaly
}

const openResolveModal = (anomaly: typeof props.anomalies.data[0]) => {
  selectedAnomaly.value = anomaly
  resolveForm.notes = ''
  resolveForm.action = 'resolve'
  showResolveModal.value = true
}

const submitResolve = () => {
  if (!selectedAnomaly.value) return
  resolveForm.post(route('anomalies.resolve', { id: selectedAnomaly.value.id }), {
    onSuccess: () => {
      showResolveModal.value = false
    }
  })
}

const applyFilter = (key: string, value: string) => {
  const filters = { ...props.filters, [key]: value, page: 1 }
  router.get(route('anomalies.index', filters))
}

const clearFilters = () => {
  router.get(route('anomalies.index'))
}
</script>

<template>
  <Head title="异常记录" />
  
  <Layout>
    <div class="space-y-6">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard title="总异常数" :value="stats.total?.total || 0" icon="alert" color="indigo" />
        <StatsCard title="待处理" :value="stats.open?.total || 0" icon="alert" color="red" />
        <StatsCard title="调查中" :value="stats.investigating?.total || 0" icon="alert" color="yellow" />
        <StatsCard title="严重级别" :value="stats.critical?.total || 0" icon="alert" color="red" />
      </div>
      
      <div class="card">
        <div class="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 class="text-lg font-semibold text-gray-900">异常授权记录</h2>
            <p class="text-sm text-gray-500">监控和处理异常授权行为，保护软件安全</p>
          </div>
          
          <div class="flex items-center gap-2">
            <input
              type="text"
              :value="filters.search"
              @input="e => applyFilter('search', (e.target as HTMLInputElement).value)"
              class="input w-full sm:w-64"
              placeholder="搜索异常编码或描述..."
            />
            <button @click="clearFilters" class="btn-secondary text-sm">清除筛选</button>
          </div>
        </div>
        
        <div class="p-4 bg-gray-50 border-b border-gray-200 flex flex-wrap gap-4">
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">状态:</label>
            <select
              :value="filters.status"
              @change="e => applyFilter('status', (e.target as HTMLSelectElement).value)"
              class="select text-sm"
            >
              <option value="">全部</option>
              <option v-for="(label, key) in statusLabels" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">类型:</label>
            <select
              :value="filters.type"
              @change="e => applyFilter('type', (e.target as HTMLSelectElement).value)"
              class="select text-sm"
            >
              <option value="">全部</option>
              <option v-for="(label, key) in typeLabels" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">严重程度:</label>
            <select
              :value="filters.severity"
              @change="e => applyFilter('severity', (e.target as HTMLSelectElement).value)"
              class="select text-sm"
            >
              <option value="">全部</option>
              <option v-for="(label, key) in severityLabels" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          <div class="lg:col-span-1 xl:col-span-1">
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th>编码</th>
                    <th>类型</th>
                    <th>严重程度</th>
                    <th>状态</th>
                    <th>创建时间</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="anomaly in anomalies.data"
                    :key="anomaly.id"
                    :class="['cursor-pointer transition-colors', selectedAnomaly?.id === anomaly.id ? 'bg-indigo-50' : '']"
                    @click="selectAnomaly(anomaly)"
                  >
                    <td>
                      <code class="text-xs font-mono bg-gray-100 px-2 py-1 rounded">{{ anomaly.code }}</code>
                    </td>
                    <td>
                      <span class="text-sm text-gray-600">{{ typeLabels[anomaly.type] || anomaly.type }}</span>
                    </td>
                    <td>
                      <span :class="severityClass(anomaly.severity)">
                        {{ severityLabels[anomaly.severity] || anomaly.severity }}
                      </span>
                    </td>
                    <td>
                      <span :class="statusClass(anomaly.status)">{{ statusLabels[anomaly.status] || anomaly.status }}</span>
                    </td>
                    <td>
                      <span class="text-xs text-gray-500">{{ formatDate(anomaly.created_at) }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
              
              <div v-if="anomalies.data.length === 0" class="p-8 text-center text-gray-500">
                <svg class="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p>暂无异常记录</p>
                <p class="text-sm mt-1">系统运行良好</p>
              </div>
            </div>
            
            <div class="p-4 border-t border-gray-200 bg-gray-50">
              <Pagination
                :meta="anomalies.meta"
                route-name="anomalies.index"
                :filters="filters"
              />
            </div>
          </div>
          
          <div class="lg:col-span-1 xl:col-span-2 bg-gray-50 border-l border-gray-200 p-4 overflow-y-auto" style="max-height: 70vh;">
            <div v-if="selectedAnomaly" class="space-y-6">
              <div class="bg-white rounded-lg border border-gray-200 p-6">
                <div class="flex items-start justify-between mb-4">
                  <div>
                    <h3 class="text-lg font-semibold text-gray-900">异常详情</h3>
                    <code class="text-sm font-mono bg-gray-100 px-2 py-1 rounded mt-1 inline-block">
                      {{ selectedAnomaly.code }}
                    </code>
                  </div>
                  <div class="flex items-center space-x-2">
                    <span :class="severityClass(selectedAnomaly.severity)">
                      {{ severityLabels[selectedAnomaly.severity] || selectedAnomaly.severity }}
                    </span>
                    <span :class="statusClass(selectedAnomaly.status)">
                      {{ statusLabels[selectedAnomaly.status] || selectedAnomaly.status }}
                    </span>
                  </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <div class="text-sm text-gray-500">异常类型</div>
                    <div class="font-medium mt-1">{{ typeLabels[selectedAnomaly.type] || selectedAnomaly.type }}</div>
                  </div>
                  <div>
                    <div class="text-sm text-gray-500">创建时间</div>
                    <div class="font-medium mt-1">{{ formatDateTime(selectedAnomaly.created_at) }}</div>
                  </div>
                  <div v-if="selectedAnomaly.resolved_at">
                    <div class="text-sm text-gray-500">处理时间</div>
                    <div class="font-medium mt-1">{{ formatDateTime(selectedAnomaly.resolved_at) }}</div>
                  </div>
                  <div v-if="selectedAnomaly.resolved_by">
                    <div class="text-sm text-gray-500">处理人</div>
                    <div class="font-medium mt-1">{{ selectedAnomaly.resolved_by }}</div>
                  </div>
                </div>
              </div>
              
              <div class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-2">异常描述</h4>
                <p class="text-gray-700">{{ selectedAnomaly.description }}</p>
              </div>
              
              <div v-if="selectedAnomaly.metadata" class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-2">详细信息</h4>
                <pre class="text-xs bg-gray-50 p-3 rounded overflow-x-auto">
{{ JSON.stringify(selectedAnomaly.metadata, null, 2) }}
                </pre>
              </div>
              
              <div v-if="selectedAnomaly.resolution_notes" class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-2">处理备注</h4>
                <p class="text-gray-700">{{ selectedAnomaly.resolution_notes }}</p>
              </div>
              
              <div v-if="canResolve && selectedAnomaly.status !== 'resolved' && selectedAnomaly.status !== 'ignored'" class="flex space-x-3">
                <button @click="openResolveModal(selectedAnomaly)" class="btn-success">
                  标记为已解决
                </button>
                <button
                  @click="() => {
                    resolveForm.action = 'ignore'
                    resolveForm.notes = ''
                    resolveForm.post(route('anomalies.resolve', { id: selectedAnomaly!.id }))
                  }"
                  class="btn-secondary"
                >
                  忽略此异常
                </button>
              </div>
            </div>
            
            <div v-else class="h-full flex items-center justify-center text-gray-400">
              <div class="text-center">
                <svg class="mx-auto h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p class="text-lg">选择左侧异常查看详情</p>
                <p class="text-sm mt-1">支持双栏对照查看</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="showResolveModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-xl max-w-md w-full">
        <div class="p-6 border-b border-gray-200">
          <h3 class="text-lg font-semibold">处理异常</h3>
        </div>
        <form @submit.prevent="submitResolve" class="p-6 space-y-4">
          <div>
            <label class="label">处理备注</label>
            <textarea
              v-model="resolveForm.notes"
              class="input"
              rows="4"
              placeholder="请输入处理备注..."
              required
            ></textarea>
          </div>
          
          <div class="flex justify-end space-x-3">
            <button type="button" @click="showResolveModal = false" class="btn-secondary">取消</button>
            <button type="submit" class="btn-primary" :disabled="resolveForm.processing">
              {{ resolveForm.processing ? '处理中...' : '确认处理' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Layout>
</template>
