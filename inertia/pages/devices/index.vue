<script setup lang="ts">
import { Head, useForm, router } from '@inertiajs/vue3'
import { ref } from 'vue'
import Layout from '../shared/Layout.vue'
import StatsCard from '../shared/StatsCard.vue'
import Pagination from '../shared/Pagination.vue'

const props = defineProps<{
  devices: {
    data: {
      id: number
      license_key_id: number
      device_id: string
      device_name: string | null
      os_name: string | null
      os_version: string | null
      machine_name: string | null
      ip_address: string | null
      status: string
      last_heartbeat: string | null
      first_activated_at: string
      license_key: {
        id: number
        key: string
        product_name: string
      }
    }[]
    meta: any
  }
  stats: {
    total: { total: number }
    active: { total: number }
    banned: { total: number }
    revoked: { total: number }
  }
  filters: {
    search: string
    status: string
    license_key_id: string
    page: number
    limit: number
  }
  canBan: boolean
}>()

const selectedDevice = ref<typeof props.devices.data[0] | null>(null)

const statusClass = (status: string) => {
  switch (status) {
    case 'active': return 'badge-success'
    case 'banned': return 'badge-danger'
    case 'revoked': return 'badge-warning'
    default: return 'badge-secondary'
  }
}

const statusLabel = (status: string) => {
  switch (status) {
    case 'active': return '正常'
    case 'banned': return '已封禁'
    case 'revoked': return '已撤销'
    default: return status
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

const banDevice = (id: number) => {
  if (!confirm('确定要封禁此设备吗？')) return
  router.post(route('devices.ban', { id }))
}

const unbanDevice = (id: number) => {
  if (!confirm('确定要解除封禁此设备吗？')) return
  router.post(route('devices.unban', { id }))
}

const selectDevice = (device: typeof props.devices.data[0]) => {
  selectedDevice.value = device
}

const applyFilter = (key: string, value: string) => {
  const filters = { ...props.filters, [key]: value, page: 1 }
  router.get(route('devices.index', filters))
}

const clearFilters = () => {
  router.get(route('devices.index'))
}
</script>

<template>
  <Head title="设备绑定" />
  
  <Layout>
    <div class="space-y-6">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard title="总设备数" :value="stats.total?.total || 0" icon="device" color="indigo" />
        <StatsCard title="正常设备" :value="stats.active?.total || 0" icon="check" color="green" />
        <StatsCard title="已封禁" :value="stats.banned?.total || 0" icon="x" color="red" />
        <StatsCard title="已撤销" :value="stats.revoked?.total || 0" icon="alert" color="yellow" />
      </div>
      
      <div class="card">
        <div class="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 class="text-lg font-semibold text-gray-900">设备绑定管理</h2>
            <p class="text-sm text-gray-500">管理已绑定设备的授权状态和封禁管理</p>
          </div>
          
          <div class="flex items-center gap-2">
            <input
              type="text"
              :value="filters.search"
              @input="e => applyFilter('search', (e.target as HTMLInputElement).value)"
              class="input w-full sm:w-64"
              placeholder="搜索设备ID或名称..."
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
              <option value="active">正常</option>
              <option value="banned">已封禁</option>
              <option value="revoked">已撤销</option>
            </select>
          </div>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          <div class="lg:col-span-1 xl:col-span-1">
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th>设备</th>
                    <th>操作系统</th>
                    <th>状态</th>
                    <th class="w-32 text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="device in devices.data"
                    :key="device.id"
                    :class="['cursor-pointer transition-colors', selectedDevice?.id === device.id ? 'bg-indigo-50' : '']"
                    @click="selectDevice(device)"
                  >
                    <td>
                      <div class="font-medium text-gray-900">{{ device.device_name || '未命名设备' }}</div>
                      <div class="text-xs text-gray-500 font-mono">{{ device.device_id }}</div>
                    </td>
                    <td>
                      <span class="text-sm text-gray-600">{{ device.os_name || '-' }}</span>
                    </td>
                    <td>
                      <span :class="statusClass(device.status)">{{ statusLabel(device.status) }}</span>
                    </td>
                    <td class="text-right">
                      <div class="flex justify-end space-x-1">
                        <button
                          v-if="canBan && device.status === 'active'"
                          @click.stop="banDevice(device.id)"
                          class="text-red-600 hover:text-red-900 text-sm"
                        >封禁</button>
                        <button
                          v-if="canBan && device.status === 'banned'"
                          @click.stop="unbanDevice(device.id)"
                          class="text-green-600 hover:text-green-900 text-sm"
                        >解封</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
              
              <div v-if="devices.data.length === 0" class="p-8 text-center text-gray-500">
                <svg class="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <p>暂无绑定设备</p>
              </div>
            </div>
            
            <div class="p-4 border-t border-gray-200 bg-gray-50">
              <Pagination
                :meta="devices.meta"
                route-name="devices.index"
                :filters="filters"
              />
            </div>
          </div>
          
          <div class="lg:col-span-1 xl:col-span-2 bg-gray-50 border-l border-gray-200 p-4 overflow-y-auto" style="max-height: 70vh;">
            <div v-if="selectedDevice" class="space-y-6">
              <div class="bg-white rounded-lg border border-gray-200 p-6">
                <div class="flex items-start justify-between mb-4">
                  <div>
                    <h3 class="text-lg font-semibold text-gray-900">{{ selectedDevice.device_name || '未命名设备' }}</h3>
                    <code class="text-sm font-mono bg-gray-100 px-2 py-1 rounded mt-1 inline-block">
                      {{ selectedDevice.device_id }}
                    </code>
                  </div>
                  <span :class="['text-lg', statusClass(selectedDevice.status)]">{{ statusLabel(selectedDevice.status) }}</span>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <div class="text-sm text-gray-500">操作系统</div>
                    <div class="font-medium mt-1">{{ selectedDevice.os_name || '-' }}</div>
                  </div>
                  <div>
                    <div class="text-sm text-gray-500">系统版本</div>
                    <div class="font-medium mt-1">{{ selectedDevice.os_version || '-' }}</div>
                  </div>
                  <div>
                    <div class="text-sm text-gray-500">机器名称</div>
                    <div class="font-medium mt-1">{{ selectedDevice.machine_name || '-' }}</div>
                  </div>
                  <div>
                    <div class="text-sm text-gray-500">IP 地址</div>
                    <div class="font-medium mt-1">{{ selectedDevice.ip_address || '-' }}</div>
                  </div>
                </div>
              </div>
              
              <div class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-4">关联激活码</h4>
                <div class="flex items-center justify-between">
                  <div>
                    <div class="font-medium">{{ selectedDevice.license_key.product_name }}</div>
                    <code class="text-sm font-mono text-gray-500">{{ selectedDevice.license_key.key }}</code>
                  </div>
                  <span class="badge-info">已绑定</span>
                </div>
              </div>
              
              <div class="bg-white rounded-lg border border-gray-200 p-6">
                <h4 class="font-medium text-gray-900 mb-4">时间信息</h4>
                <div class="space-y-3">
                  <div class="flex justify-between">
                    <span class="text-sm text-gray-500">首次激活时间</span>
                    <span class="font-medium">{{ formatDateTime(selectedDevice.first_activated_at) }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-sm text-gray-500">最后心跳时间</span>
                    <span class="font-medium">{{ formatDateTime(selectedDevice.last_heartbeat) }}</span>
                  </div>
                </div>
              </div>
              
              <div class="flex space-x-3">
                <button
                  v-if="canBan && selectedDevice.status === 'active'"
                  @click="banDevice(selectedDevice.id)"
                  class="btn-danger"
                >封禁此设备</button>
                <button
                  v-if="canBan && selectedDevice.status === 'banned'"
                  @click="unbanDevice(selectedDevice.id)"
                  class="btn-success"
                >解除封禁</button>
              </div>
            </div>
            
            <div v-else class="h-full flex items-center justify-center text-gray-400">
              <div class="text-center">
                <svg class="mx-auto h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <p class="text-lg">选择左侧设备查看详情</p>
                <p class="text-sm mt-1">支持双栏对照查看</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Layout>
</template>
