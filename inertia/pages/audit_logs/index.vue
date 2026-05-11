<script setup lang="ts">
import { Head, router } from '@inertiajs/vue3'
import { ref } from 'vue'
import Layout from '../shared/Layout.vue'
import Pagination from '../shared/Pagination.vue'

const props = defineProps<{
  logs: {
    data: {
      id: number
      action: string
      target_type: string
      target_id: string | null
      actor_name: string | null
      old_values: string | null
      new_values: string | null
      ip_address: string | null
      user_agent: string | null
      created_at: string
    }[]
    meta: any
  }
  filters: {
    search: string
    action: string
    target_type: string
    actor_name: string
    page: number
    limit: number
  }
}>()

const selectedLog = ref<typeof props.logs.data[0] | null>(null)

const actionLabels: Record<string, string> = {
  create: '创建',
  read: '读取',
  update: '更新',
  delete: '删除',
  ban: '封禁',
  unban: '解封',
  revoke: '撤销',
  activate: '激活',
  import: '导入',
  export: '导出',
  resolve: '解决',
  ignore: '忽略',
}

const actionClass = (action: string) => {
  switch (action) {
    case 'create': return 'badge-success'
    case 'update': return 'badge-info'
    case 'delete': return 'badge-danger'
    case 'ban': return 'badge-danger'
    case 'revoke': return 'badge-danger'
    default: return 'badge-secondary'
  }
}

const formatDateTime = (date: string | null) => {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

const selectLog = (log: typeof props.logs.data[0]) => {
  selectedLog.value = log
}

const applyFilter = (key: string, value: string) => {
  const filters = { ...props.filters, [key]: value, page: 1 }
  router.get(route('audit-logs.index', filters))
}

const clearFilters = () => {
  router.get(route('audit-logs.index'))
}

const parseJson = (str: string | null) => {
  if (!str) return null
  try {
    return JSON.stringify(JSON.parse(str), null, 2)
  } catch {
    return str
  }
}
</script>

<template>
  <Head title="审计日志" />
  
  <Layout>
    <div class="space-y-6">
      <div class="card">
        <div class="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 class="text-lg font-semibold text-gray-900">审计日志</h2>
            <p class="text-sm text-gray-500">记录所有操作历史，确保合规性和可追溯性</p>
          </div>
          
          <div class="flex items-center gap-2">
            <input
              type="text"
              :value="filters.search"
              @input="e => applyFilter('search', (e.target as HTMLInputElement).value)"
              class="input w-full sm:w-64"
              placeholder="搜索目标或操作人..."
            />
            <button @click="clearFilters" class="btn-secondary text-sm">清除筛选</button>
          </div>
        </div>
        
        <div class="p-4 bg-gray-50 border-b border-gray-200 flex flex-wrap gap-4">
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">操作类型:</label>
            <select
              :value="filters.action"
              @change="e => applyFilter('action', (e.target as HTMLSelectElement).value)"
              class="select text-sm"
            >
              <option value="">全部</option>
              <option v-for="(label, key) in actionLabels" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">目标类型:</label>
            <select
              :value="filters.target_type"
              @change="e => applyFilter('target_type', (e.target as HTMLSelectElement).value)"
              class="select text-sm"
            >
              <option value="">全部</option>
              <option value="license_key">激活码</option>
              <option value="device">设备</option>
              <option value="anomaly">异常</option>
              <option value="user">用户</option>
              <option value="system">系统</option>
              <option value="auth">认证</option>
            </select>
          </div>
          
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">操作人:</label>
            <input
              type="text"
              :value="filters.actor_name"
              @input="e => applyFilter('actor_name', (e.target as HTMLInputElement).value)"
              class="input text-sm"
              placeholder="操作人..."
            />
          </div>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          <div class="lg:col-span-1 xl:col-span-1">
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th>操作</th>
                    <th>目标</th>
                    <th>操作人</th>
                    <th>时间</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="log in logs.data"
                    :key="log.id"
                    :class="['cursor-pointer transition-colors', selectedLog?.id === log.id ? 'bg-indigo-50' : '']"
                    @click="selectLog(log)"
                  >
                    <td>
                      <span :class="actionClass(log.action)">
                        {{ actionLabels[log.action] || log.action }}
                      </span>
                    </td>
                    <td>
                      <div class="text-sm text-gray-900">
                        {{ log.target_type === 'license_key' ? '激活码' :
                           log.target_type === 'device' ? '设备' :
                           log.target_type === 'anomaly' ? '异常' :
                           log.target_type === 'user' ? '用户' :
                           log.target_type === 'auth' ? '认证' :
                           log.target_type }}
                      </div>
                      <div v-if="log.target_id" class="text-xs text-gray-500 font-mono">#{{ log.target_id }}</div>
                    </td>
                    <td>
                      <span class="text-sm text-gray-600">{{ log.actor_name || 'system' }}</span>
                    </td>
                    <td>
                      <span class="text-xs text-gray-500">{{ formatDateTime(log.created_at) }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
              
              <div v-if="logs.data.length === 0" class="p-8 text-center text-gray-500">
                <svg class="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>暂无审计日志</p>
              </div>
            </div>
            
            <div class="p-4 border-t border-gray-200 bg-gray-50">
              <Pagination
                :meta="logs.meta"
                route-name="audit-logs.index"
                :filters="filters"
              />
            </div>
          </div>
          
          <div class="lg:col-span-1 xl:col-span-2 bg-gray-50 border-l border-gray-200 p-4 overflow-y-auto" style="max-height: 70vh;">
            <div v-if="selectedLog" class="space-y-6">
              <div class="bg-white rounded-lg border border-gray-200 p-6">
                <div class="flex items-start justify-between mb-4">
                  <div>
                    <h3 class="text-lg font-semibold text-gray-900">日志详情</h3>
                    <div class="flex items-center space-x-2 mt-1">
                      <span :class="actionClass(selectedLog.action)">
                        {{ actionLabels[selectedLog.action] || selectedLog.action }}
                      </span>
                      <span class="text-sm text-gray-500">
                        {{ selectedLog.target_type === 'license_key' ? '激活码' :
                           selectedLog.target_type === 'device' ? '设备' :
                           selectedLog.target_type === 'anomaly' ? '异常' :
                           selectedLog.target_type === 'user' ? '用户' :
                           selectedLog.target_type }}
                        {{ selectedLog.target_id ? `#${selectedLog.target_id}` : '' }}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <div class="text-sm text-gray-500">操作人</div>
                    <div class="font-medium mt-1">{{ selectedLog.actor_name || 'system' }}</div>
                  </div>
                  <div>
                    <div class="text-sm text-gray-500">时间</div>
                    <div class="font-medium mt-1">{{ formatDateTime(selectedLog.created_at) }}</div>
                  </div>
                  <div v-if="selectedLog.ip_address">
                    <div class="text-sm text-gray-500">IP 地址</div>
                    <div class="font-medium mt-1 font-mono text-sm">{{ selectedLog.ip_address }}</div>
                  </div>
                </div>
              </div>
              
              <div v-if="selectedLog.old_values" class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-2">更改前</h4>
                <pre class="text-xs bg-gray-50 p-3 rounded overflow-x-auto">
{{ parseJson(selectedLog.old_values) }}
                </pre>
              </div>
              
              <div v-if="selectedLog.new_values" class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-2">更改后</h4>
                <pre class="text-xs bg-gray-50 p-3 rounded overflow-x-auto">
{{ parseJson(selectedLog.new_values) }}
                </pre>
              </div>
              
              <div v-if="selectedLog.user_agent" class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-2">用户代理</h4>
                <p class="text-xs text-gray-600 break-all">{{ selectedLog.user_agent }}</p>
              </div>
            </div>
            
            <div v-else class="h-full flex items-center justify-center text-gray-400">
              <div class="text-center">
                <svg class="mx-auto h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p class="text-lg">选择左侧日志查看详情</p>
                <p class="text-sm mt-1">支持双栏对照查看</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Layout>
</template>
