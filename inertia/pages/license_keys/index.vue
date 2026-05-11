<script setup lang="ts">
import { Head, useForm, router, usePage } from '@inertiajs/vue3'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import Layout from '../shared/Layout.vue'
import StatsCard from '../shared/StatsCard.vue'
import Pagination from '../shared/Pagination.vue'

const page = usePage()

const props = defineProps<{
  licenseKeys: {
    data: {
      id: number
      key: string
      product_name: string
      edition: string | null
      license_type: string
      max_devices: number
      status: string
      expires_at: string | null
      max_uses: number | null
      used_count: number
      notes: string | null
      created_at: string
      devices: {
        id: number
        device_id: string
        device_name: string | null
        status: string
        first_activated_at: string
      }[]
    }[]
    meta: any
  }
  products: string[]
  stats: {
    total: { total: number }
    active: { total: number }
    expired: { total: number }
    revoked: { total: number }
  }
  filters: {
    search: string
    status: string
    license_type: string
    product_name: string
    page: number
    limit: number
  }
  canEdit: boolean
  canDelete: boolean
}>()

const showGenerateModal = ref(false)
const showImportModal = ref(false)
const showEditModal = ref(false)
const selectedIds = ref<number[]>([])
const showBulkActions = ref(false)

const selectedKey = ref<typeof props.licenseKeys.data[0] | null>(null)

const generateForm = useForm({
  productName: '通用产品',
  edition: '',
  licenseType: 'permanent',
  maxDevices: 1,
  expiresAt: '',
  maxUses: '',
  notes: '',
  count: 1,
})

const importForm = useForm({
  keys: '',
  productName: '导入产品',
  licenseType: 'permanent',
  maxDevices: 1,
  expiresAt: '',
})

const editForm = useForm({
  productName: '',
  edition: '',
  licenseType: 'permanent',
  maxDevices: 1,
  status: 'active',
  expiresAt: '',
  maxUses: '',
  notes: '',
})

const bulkForm = useForm({
  ids: [] as number[],
  action: 'revoke',
  values: {} as Record<string, any>,
})

const statusClass = (status: string) => {
  switch (status) {
    case 'active': return 'badge-success'
    case 'inactive': return 'badge-secondary'
    case 'expired': return 'badge-warning'
    case 'revoked': return 'badge-danger'
    case 'banned': return 'badge-danger'
    default: return 'badge-secondary'
  }
}

const statusLabel = (status: string) => {
  switch (status) {
    case 'active': return '激活'
    case 'inactive': return '未激活'
    case 'expired': return '已过期'
    case 'revoked': return '已撤销'
    case 'banned': return '已封禁'
    default: return status
  }
}

const licenseTypeLabel = (type: string) => {
  switch (type) {
    case 'permanent': return '永久'
    case 'subscription': return '订阅'
    case 'trial': return '试用'
    default: return type
  }
}

const formatDate = (date: string | null) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN')
}

const selectRow = (id: number, event: Event) => {
  event.stopPropagation()
  const index = selectedIds.value.indexOf(id)
  if (index > -1) {
    selectedIds.value.splice(index, 1)
  } else {
    selectedIds.value.push(id)
  }
  showBulkActions.value = selectedIds.value.length > 0
}

const selectAll = () => {
  if (selectedIds.value.length === props.licenseKeys.data.length) {
    selectedIds.value = []
  } else {
    selectedIds.value = props.licenseKeys.data.map(k => k.id)
  }
  showBulkActions.value = selectedIds.value.length > 0
}

const selectKey = (key: typeof props.licenseKeys.data[0]) => {
  selectedKey.value = key
}

const editKey = (key: typeof props.licenseKeys.data[0]) => {
  editForm.productName = key.product_name
  editForm.edition = key.edition || ''
  editForm.licenseType = key.license_type
  editForm.maxDevices = key.max_devices
  editForm.status = key.status
  editForm.expiresAt = key.expires_at || ''
  editForm.maxUses = key.max_uses ? String(key.max_uses) : ''
  editForm.notes = key.notes || ''
  showEditModal.value = true
  selectedKey.value = key
}

const submitGenerate = () => {
  generateForm.post(route('license-keys.generate'), {
    onSuccess: () => {
      showGenerateModal.value = false
      generateForm.reset()
    }
  })
}

const submitImport = () => {
  importForm.post(route('license-keys.import'), {
    onSuccess: () => {
      showImportModal.value = false
      importForm.reset()
    }
  })
}

const submitEdit = () => {
  if (!selectedKey.value) return
  editForm.put(route('license-keys.update', { id: selectedKey.value.id }), {
    onSuccess: () => {
      showEditModal.value = false
    }
  })
}

const executeBulk = (action: string) => {
  bulkForm.ids = selectedIds.value
  bulkForm.action = action
  bulkForm.post(route('license-keys.bulkUpdate'), {
    onSuccess: () => {
      selectedIds.value = []
      showBulkActions.value = false
    }
  })
}

const deleteKey = (id: number) => {
  if (!confirm('确定要删除此激活码吗？此操作不可撤销。')) return
  router.delete(route('license-keys.destroy', { id }))
}

const applyFilter = (key: string, value: string) => {
  const filters = { ...props.filters, [key]: value, page: 1 }
  router.get(route('license-keys.index', filters))
}

const clearFilters = () => {
  router.get(route('license-keys.index'))
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    showGenerateModal.value = false
    showImportModal.value = false
    showEditModal.value = false
  }
  if (e.key === 'g' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    showGenerateModal.value = true
  }
  if (e.key === 'i' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    showImportModal.value = true
  }
}

const allSelected = computed(() => 
  props.licenseKeys.data.length > 0 && 
  selectedIds.value.length === props.licenseKeys.data.length
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Head title="激活码管理" />
  
  <Layout>
    <div class="space-y-6">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard title="总激活码" :value="stats.total?.total || 0" icon="key" color="indigo" />
        <StatsCard title="激活中" :value="stats.active?.total || 0" icon="check" color="green" />
        <StatsCard title="已过期" :value="stats.expired?.total || 0" icon="alert" color="yellow" />
        <StatsCard title="已撤销" :value="stats.revoked?.total || 0" icon="x" color="red" />
      </div>
      
      <div class="card">
        <div class="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div class="flex items-center space-x-2 flex-wrap gap-2">
            <button
              v-if="canEdit"
              @click="showGenerateModal = true"
              class="btn-primary"
            >
              <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              生成激活码
              <kbd class="ml-2 px-1.5 py-0.5 bg-indigo-800 text-indigo-200 text-xs rounded">Ctrl+G</kbd>
            </button>
            
            <button
              v-if="canEdit"
              @click="showImportModal = true"
              class="btn-secondary"
            >
              <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              导入
              <kbd class="ml-2 px-1.5 py-0.5 bg-gray-200 text-gray-600 text-xs rounded">Ctrl+I</kbd>
            </button>
            
            <div v-if="showBulkActions" class="flex items-center space-x-2 pl-4 border-l border-gray-300">
              <span class="text-sm text-gray-600">已选 {{ selectedIds.length }} 项</span>
              <button v-if="canEdit" @click="executeBulk('revoke')" class="btn-danger text-xs">批量撤销</button>
              <button v-if="canEdit" @click="executeBulk('activate')" class="btn-success text-xs">批量激活</button>
              <button v-if="canEdit" @click="executeBulk('ban')" class="btn-danger text-xs">批量封禁</button>
            </div>
          </div>
          
          <div class="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              type="text"
              :value="filters.search"
              @input="e => applyFilter('search', (e.target as HTMLInputElement).value)"
              class="input w-full sm:w-64"
              placeholder="搜索激活码或产品..."
            />
            
            <button @click="clearFilters" class="btn-secondary text-sm">
              清除筛选
            </button>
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
              <option value="active">激活</option>
              <option value="inactive">未激活</option>
              <option value="expired">已过期</option>
              <option value="revoked">已撤销</option>
              <option value="banned">已封禁</option>
            </select>
          </div>
          
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">类型:</label>
            <select
              :value="filters.license_type"
              @change="e => applyFilter('license_type', (e.target as HTMLSelectElement).value)"
              class="select text-sm"
            >
              <option value="">全部</option>
              <option value="permanent">永久</option>
              <option value="subscription">订阅</option>
              <option value="trial">试用</option>
            </select>
          </div>
          
          <div class="flex items-center space-x-2">
            <label class="text-sm text-gray-600">产品:</label>
            <select
              :value="filters.product_name"
              @change="e => applyFilter('product_name', (e.target as HTMLSelectElement).value)"
              class="select text-sm"
            >
              <option value="">全部</option>
              <option v-for="p in products" :key="p" :value="p">{{ p }}</option>
            </select>
          </div>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          <div class="lg:col-span-1 xl:col-span-1 overflow-hidden">
            <div class="overflow-x-auto">
              <table class="table">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="w-10">
                      <input
                        type="checkbox"
                        class="checkbox"
                        :checked="allSelected"
                        @change="selectAll"
                      />
                    </th>
                    <th>激活码</th>
                    <th>产品</th>
                    <th>状态</th>
                    <th>类型</th>
                    <th class="w-32 text-right">操作</th>
                  </tr>
                </thead>
                <tbody class="bg-white divide-y divide-gray-200">
                  <tr
                    v-for="key in licenseKeys.data"
                    :key="key.id"
                    :class="['cursor-pointer transition-colors', selectedKey?.id === key.id ? 'bg-indigo-50' : '']"
                    @click="selectKey(key)"
                  >
                    <td @click.stop>
                      <input
                        type="checkbox"
                        class="checkbox"
                        :checked="selectedIds.includes(key.id)"
                        @change="e => selectRow(key.id, e)"
                      />
                    </td>
                    <td>
                      <code class="text-xs font-mono bg-gray-100 px-2 py-1 rounded">{{ key.key }}</code>
                    </td>
                    <td>
                      <div class="font-medium text-gray-900">{{ key.product_name }}</div>
                      <div v-if="key.edition" class="text-xs text-gray-500">{{ key.edition }}</div>
                    </td>
                    <td>
                      <span :class="statusClass(key.status)">{{ statusLabel(key.status) }}</span>
                    </td>
                    <td>
                      <span class="text-sm text-gray-600">{{ licenseTypeLabel(key.license_type) }}</span>
                    </td>
                    <td class="text-right">
                      <div class="flex justify-end space-x-1">
                        <button
                          v-if="canEdit"
                            @click.stop="editKey(key)"
                            class="text-indigo-600 hover:text-indigo-900"
                          >编辑</button>
                        <button v-if="canDelete" @click.stop="deleteKey(key.id)" class="text-red-600 hover:text-red-900">
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
              
              <div v-if="licenseKeys.data.length === 0" class="p-8 text-center text-gray-500">
                <svg class="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>暂无激活码数据</p>
                <p class="text-sm mt-1">点击上方"生成激活码"按钮开始</p>
              </div>
            </div>
            
            <div class="p-4 border-t border-gray-200 bg-gray-50">
              <Pagination
                :meta="licenseKeys.meta"
                route-name="license-keys.index"
                :filters="filters"
              />
            </div>
          </div>
          
          <div class="lg:col-span-1 xl:col-span-2 bg-gray-50 border-l border-gray-200 p-4 overflow-y-auto" style="max-height: 70vh;">
            <div v-if="selectedKey" class="space-y-6">
              <div class="flex items-start justify-between">
                <div>
                  <h3 class="text-lg font-semibold text-gray-900">激活码详情</h3>
                  <code class="text-sm font-mono bg-gray-200 px-2 py-1 rounded mt-1 inline-block">
                    {{ selectedKey.key }}
                  </code>
                </div>
                <span :class="['text-lg', statusClass(selectedKey.status)]">
                  {{ statusLabel(selectedKey.status) }}
                </span>
              </div>
              
              <div class="grid grid-cols-2 gap-4">
                <div class="bg-white p-4 rounded-lg border border-gray-200">
                  <div class="text-sm text-gray-500">产品名称</div>
                  <div class="font-medium mt-1">{{ selectedKey.product_name }}</div>
                </div>
                <div class="bg-white p-4 rounded-lg border border-gray-200">
                  <div class="text-sm text-gray-500">版本</div>
                  <div class="font-medium mt-1">{{ selectedKey.edition || '-' }}</div>
                </div>
                <div class="bg-white p-4 rounded-lg border border-gray-200">
                  <div class="text-sm text-gray-500">授权类型</div>
                  <div class="font-medium mt-1">{{ licenseTypeLabel(selectedKey.license_type) }}</div>
                </div>
                <div class="bg-white p-4 rounded-lg border border-gray-200">
                  <div class="text-sm text-gray-500">最大设备数</div>
                  <div class="font-medium mt-1">{{ selectedKey.max_devices }}</div>
                </div>
                <div class="bg-white p-4 rounded-lg border border-gray-200">
                  <div class="text-sm text-gray-500">使用次数</div>
                  <div class="font-medium mt-1">
                    {{ selectedKey.used_count }}{{ selectedKey.max_uses ? ` / ${selectedKey.max_uses}` : '' }}
                  </div>
                </div>
                <div class="bg-white p-4 rounded-lg border border-gray-200">
                  <div class="text-sm text-gray-500">过期时间</div>
                  <div class="font-medium mt-1">{{ formatDate(selectedKey.expires_at) }}</div>
                </div>
              </div>
              
              <div class="bg-white p-4 rounded-lg border border-gray-200">
                <div class="text-sm text-gray-500 mb-2">备注</div>
                <div class="text-gray-900">{{ selectedKey.notes || '-' }}</div>
              </div>
              
              <div class="bg-white p-4 rounded-lg border border-gray-200">
                <div class="flex items-center justify-between mb-4">
                  <h4 class="font-medium text-gray-900">已绑定设备 ({{ selectedKey.devices?.length || 0 }}/{{ selectedKey.max_devices }})</h4>
                </div>
                
                <div v-if="selectedKey.devices?.length" class="space-y-3">
                  <div
                    v-for="device in selectedKey.devices"
                    :key="device.id"
                    class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <div class="font-medium text-sm">{{ device.device_name || device.device_id }}</div>
                      <div class="text-xs text-gray-500">激活于 {{ formatDate(device.first_activated_at) }}</div>
                    </div>
                    <span :class="statusClass(device.status)">
                      {{ device.status === 'active' ? '正常' : device.status === 'banned' ? '已封禁' : '已撤销' }}
                    </span>
                  </div>
                </div>
                <div v-else class="text-center py-8 text-gray-500 text-sm">
                  暂无绑定设备
                </div>
              </div>
            </div>
            
            <div v-else class="h-full flex items-center justify-center text-gray-400">
              <div class="text-center">
                <svg class="mx-auto h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <p class="text-lg">选择左侧激活码查看详情</p>
                <p class="text-sm mt-1">支持双栏对照查看</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="showGenerateModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div class="p-6 border-b border-gray-200">
          <h3 class="text-lg font-semibold">生成激活码</h3>
        </div>
        <form @submit.prevent="submitGenerate" class="p-6 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">产品名称 *</label>
              <input type="text" v-model="generateForm.productName" class="input" required />
            </div>
            <div>
              <label class="label">版本</label>
              <input type="text" v-model="generateForm.edition" class="input" placeholder="如：专业版" />
            </div>
            <div>
              <label class="label">授权类型 *</label>
              <select v-model="generateForm.licenseType" class="select" required>
                <option value="permanent">永久授权</option>
                <option value="subscription">订阅授权</option>
                <option value="trial">试用授权</option>
              </select>
            </div>
            <div>
              <label class="label">最大设备数 *</label>
              <input type="number" v-model="generateForm.maxDevices" class="input" min="1" required />
            </div>
            <div>
              <label class="label">过期时间</label>
              <input type="date" v-model="generateForm.expiresAt" class="input" />
            </div>
            <div>
              <label class="label">最大使用次数</label>
              <input type="number" v-model="generateForm.maxUses" class="input" min="1" placeholder="留空表示不限" />
            </div>
            <div class="col-span-2">
              <label class="label">生成数量</label>
              <input type="number" v-model="generateForm.count" class="input" min="1" max="100" required />
            </div>
          </div>
          
          <div>
            <label class="label">备注</label>
            <textarea v-model="generateForm.notes" class="input" rows="2" placeholder="可选"></textarea>
          </div>
          
          <div class="flex justify-end space-x-3 pt-4">
            <button type="button" @click="showGenerateModal = false" class="btn-secondary">取消</button>
            <button type="submit" class="btn-primary" :disabled="generateForm.processing">
              {{ generateForm.processing ? '生成中...' : '生成' }}
            </button>
          </div>
        </form>
      </div>
    </div>
    
    <div v-if="showImportModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div class="p-6 border-b border-gray-200">
          <h3 class="text-lg font-semibold">导入激活码</h3>
        </div>
        <form @submit.prevent="submitImport" class="p-6 space-y-4">
          <div>
            <label class="label">激活码列表 *</label>
            <textarea
              v-model="importForm.keys"
              class="input"
              rows="6"
              placeholder="每行一个激活码，或使用逗号/分号分隔"
              required
            ></textarea>
            <p class="text-xs text-gray-500 mt-1">支持换行、逗号、分号分隔多个激活码</p>
          </div>
          
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">产品名称 *</label>
              <input type="text" v-model="importForm.productName" class="input" required />
            </div>
            <div>
              <label class="label">授权类型 *</label>
              <select v-model="importForm.licenseType" class="select" required>
                <option value="permanent">永久授权</option>
                <option value="subscription">订阅授权</option>
                <option value="trial">试用授权</option>
              </select>
            </div>
            <div>
              <label class="label">最大设备数 *</label>
              <input type="number" v-model="importForm.maxDevices" class="input" min="1" required />
            </div>
            <div>
              <label class="label">过期时间</label>
              <input type="date" v-model="importForm.expiresAt" class="input" />
            </div>
          </div>
          
          <div class="flex justify-end space-x-3 pt-4">
            <button type="button" @click="showImportModal = false" class="btn-secondary">取消</button>
            <button type="submit" class="btn-primary" :disabled="importForm.processing">
              {{ importForm.processing ? '导入中...' : '导入' }}
            </button>
          </div>
        </form>
      </div>
    </div>
    
    <div v-if="showEditModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div class="p-6 border-b border-gray-200">
          <h3 class="text-lg font-semibold">编辑激活码</h3>
        </div>
        <form @submit.prevent="submitEdit" class="p-6 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">产品名称</label>
              <input type="text" v-model="editForm.productName" class="input" />
            </div>
            <div>
              <label class="label">版本</label>
              <input type="text" v-model="editForm.edition" class="input" />
            </div>
            <div>
              <label class="label">授权类型</label>
              <select v-model="editForm.licenseType" class="select">
                <option value="permanent">永久授权</option>
                <option value="subscription">订阅授权</option>
                <option value="trial">试用授权</option>
              </select>
            </div>
            <div>
              <label class="label">状态</label>
              <select v-model="editForm.status" class="select">
                <option value="active">激活</option>
                <option value="inactive">未激活</option>
                <option value="expired">已过期</option>
                <option value="revoked">已撤销</option>
                <option value="banned">已封禁</option>
              </select>
            </div>
            <div>
              <label class="label">最大设备数</label>
              <input type="number" v-model="editForm.maxDevices" class="input" min="1" />
            </div>
            <div>
              <label class="label">过期时间</label>
              <input type="date" v-model="editForm.expiresAt" class="input" />
            </div>
          </div>
          
          <div>
            <label class="label">备注</label>
            <textarea v-model="editForm.notes" class="input" rows="2"></textarea>
          </div>
          
          <div class="flex justify-end space-x-3 pt-4">
            <button type="button" @click="showEditModal = false" class="btn-secondary">取消</button>
            <button type="submit" class="btn-primary" :disabled="editForm.processing">
              {{ editForm.processing ? '保存中...' : '保存' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Layout>
</template>
