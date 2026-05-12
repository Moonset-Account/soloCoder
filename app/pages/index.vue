<template>
  <div>
    <div class="card">
      <div class="flex justify-between items-center mb-4">
        <h2 class="card-title" style="margin-bottom: 0;">批量导入与清洗</h2>
        <div class="flex gap-2">
          <button class="btn btn-secondary" @click="loadSampleData">
            📥 加载示例数据
          </button>
          <button class="btn btn-primary" @click="showImportModal = true">
            ➕ 批量导入
          </button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="filter-item">
          <select v-model="filters.status" class="form-select" @change="loadShipments">
            <option value="">全部状态</option>
            <option value="pending">待处理</option>
            <option value="cleaned">已清洗</option>
            <option value="verified">已审核</option>
            <option value="exception">异常</option>
            <option value="printed">已打印</option>
          </select>
        </div>
        <div class="filter-item">
          <select v-model="filters.has_exception" class="form-select" @change="loadShipments">
            <option value="">全部异常</option>
            <option value="true">有异常</option>
            <option value="false">无异常</option>
          </select>
        </div>
        <div class="filter-item">
          <input 
            v-model="filters.search" 
            class="form-input" 
            placeholder="搜索运单号/订单号/收件人..."
            @keyup.enter="loadShipments"
          />
        </div>
        <button class="btn btn-secondary" @click="loadShipments">🔍 搜索</button>
      </div>

      <div v-if="selectedIds.length > 0" class="batch-actions">
        <span class="text-sm">已选择 {{ selectedIds.length }} 条记录</span>
        <button v-if="isReviewer" class="btn btn-success btn-sm" @click="batchVerify">
          ✅ 批量审核
        </button>
        <button class="btn btn-primary btn-sm" @click="batchAddToPrint">
          🖨️ 加入打印队列
        </button>
        <button class="btn btn-secondary btn-sm" @click="selectedIds = []">
          取消选择
        </button>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="shipments.length === 0" class="empty-state">
        <div class="empty-icon">📦</div>
        <div class="empty-title">暂无数据</div>
        <p>点击"加载示例数据"或"批量导入"开始使用</p>
      </div>

      <div v-else class="table-wrapper">
        <table class="table">
          <thead>
            <tr>
              <th style="width: 40px;">
                <input 
                  type="checkbox" 
                  :checked="isAllSelected" 
                  @change="toggleSelectAll"
                />
              </th>
              <th>运单号</th>
              <th>订单号</th>
              <th>收件人</th>
              <th>清洗置信度</th>
              <th>状态</th>
              <th>异常类型</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="shipment in shipments" :key="shipment.id">
              <td>
                <input 
                  type="checkbox" 
                  :checked="selectedIds.includes(shipment.id)"
                  @change="toggleSelect(shipment.id)"
                />
              </td>
              <td><strong>{{ shipment.tracking_number }}</strong></td>
              <td>{{ shipment.order_number }}</td>
              <td>{{ shipment.recipient_name }}</td>
              <td style="width: 150px;">
                <div class="confidence-bar">
                  <div 
                    class="confidence-fill"
                    :class="getConfidenceClass(shipment.confidence_score)"
                    :style="{ width: shipment.confidence_score + '%' }"
                  ></div>
                </div>
                <div class="text-xs text-gray-500 mt-1">{{ shipment.confidence_score }}%</div>
              </td>
              <td>
                <span :class="['badge', `status-${shipment.status}`]">
                  {{ getStatusText(shipment.status) }}
                </span>
              </td>
              <td>
                <span v-if="shipment.has_exception" class="badge badge-danger">
                  {{ shipment.exception_type || '未知异常' }}
                </span>
                <span v-else class="badge badge-success">正常</span>
              </td>
              <td class="text-sm text-gray-500">{{ formatDate(shipment.created_at) }}</td>
              <td>
                <div class="flex gap-2">
                  <button class="btn btn-sm btn-secondary" @click="openCompare(shipment)">
                    👁️ 校对
                  </button>
                  <button v-if="isReviewer && shipment.status !== 'verified'" class="btn btn-sm btn-success" @click="verifyShipment(shipment.id)">
                    ✅ 审核
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="pagination">
          <button 
            class="pagination-btn" 
            :disabled="page <= 1" 
            @click="page--; loadShipments()"
          >
            上一页
          </button>
          <span class="pagination-btn active">{{ page }}</span>
          <button 
            class="pagination-btn" 
            :disabled="page * limit >= total" 
            @click="page++; loadShipments()"
          >
            下一页
          </button>
          <span class="text-sm text-gray-500" style="line-height: 36px; margin-left: 12px;">
            共 {{ total }} 条
          </span>
        </div>
      </div>
    </div>

    <div v-if="showImportModal" class="modal-overlay" @click.self="showImportModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>批量导入数据</h3>
          <button class="modal-close" @click="showImportModal = false">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">粘贴 JSON 数据</label>
            <textarea 
              v-model="importData" 
              class="form-input" 
              rows="10"
              placeholder='[{"order_number": "ORD001", "original_address": "...", "recipient_name": "张三", "phone": "13800138000"}]'
            ></textarea>
          </div>
          <div class="text-sm text-gray-500">
            支持字段：order_number, original_address, recipient_name, phone, tracking_number
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showImportModal = false">取消</button>
          <button class="btn btn-primary" @click="doImport">确认导入</button>
        </div>
      </div>
    </div>

    <div v-if="selectedShipment" class="modal-overlay" @click.self="selectedShipment = null">
      <div class="modal modal-large">
        <div class="modal-header">
          <h3>双栏地址校对 - {{ selectedShipment.tracking_number }}</h3>
          <button class="modal-close" @click="selectedShipment = null">×</button>
        </div>
        <div class="modal-body">
          <div class="two-column">
            <div class="address-column">
              <div class="address-title">📄 原始地址</div>
              <div class="address-content">{{ selectedShipment.original_address }}</div>
              <div class="mt-4">
                <div class="text-sm font-medium mb-2">收件人: {{ selectedShipment.recipient_name }}</div>
                <div class="text-sm font-medium">联系电话: {{ selectedShipment.phone }}</div>
              </div>
            </div>
            <div class="address-column">
              <div class="address-title">✨ 清洗后地址</div>
              <div class="form-group">
                <label class="form-label">国家</label>
                <input v-model="editForm.country" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">省份</label>
                <input v-model="editForm.province" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">城市</label>
                <input v-model="editForm.city" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">区县</label>
                <input v-model="editForm.district" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">详细街道</label>
                <input v-model="editForm.street" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">邮编</label>
                <input v-model="editForm.zip_code" class="form-input" />
              </div>
            </div>
          </div>

          <div class="mt-4">
            <h4 class="font-medium mb-3">📊 物流节点时间线</h4>
            <div class="timeline">
              <div v-for="node in logisticsNodes" :key="node.id" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-title">{{ node.node_name }}</div>
                  <div class="timeline-time">{{ node.operator }} · {{ formatDate(node.happened_at) }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="selectedShipment = null">关闭</button>
          <button v-if="isReviewer" class="btn btn-success" @click="saveAndVerify">💾 保存并审核</button>
          <button class="btn btn-primary" @click="saveEdit">💾 保存修改</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { isReviewer, user } = useAuth()
const { success, error } = useToast()

const loading = ref(false)
const shipments = ref<any[]>([])
const selectedIds = ref<number[]>([])
const showImportModal = ref(false)
const importData = ref('')
const selectedShipment = ref<any>(null)
const logisticsNodes = ref<any[]>([])

const page = ref(1)
const limit = ref(20)
const total = ref(0)

const filters = ref({
  status: '',
  has_exception: '',
  search: '',
})

const editForm = ref({
  country: '',
  province: '',
  city: '',
  district: '',
  street: '',
  zip_code: '',
})

const isAllSelected = computed(() => {
  return shipments.value.length > 0 && selectedIds.value.length === shipments.value.length
})

const loadShipments = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams({
      page: page.value.toString(),
      limit: limit.value.toString(),
      ...filters.value,
    })
    const res: any = await $fetch(`/api/shipments?${params}`)
    shipments.value = res.data
    total.value = res.total
  } catch (e) {
    error('加载数据失败')
  } finally {
    loading.value = false
  }
}

const loadSampleData = async () => {
  loading.value = true
  try {
    await $fetch('/api/sample-data', { method: 'POST' })
    success('示例数据加载成功')
    loadShipments()
  } catch (e) {
    error('加载失败或数据已存在')
  } finally {
    loading.value = false
  }
}

const doImport = async () => {
  if (!importData.value.trim()) {
    error('请输入导入数据')
    return
  }

  try {
    const data = JSON.parse(importData.value)
    await $fetch('/api/shipments/import', {
      method: 'POST',
      body: { data, operator: user.value.fullName },
    })
    success('导入成功')
    showImportModal.value = false
    importData.value = ''
    loadShipments()
  } catch (e) {
    error('导入失败，请检查数据格式')
  }
}

const toggleSelect = (id: number) => {
  const index = selectedIds.value.indexOf(id)
  if (index > -1) {
    selectedIds.value.splice(index, 1)
  } else {
    selectedIds.value.push(id)
  }
}

const toggleSelectAll = () => {
  if (isAllSelected.value) {
    selectedIds.value = []
  } else {
    selectedIds.value = shipments.value.map(s => s.id)
  }
}

const openCompare = async (shipment: any) => {
  selectedShipment.value = shipment
  editForm.value = {
    country: shipment.country,
    province: shipment.province,
    city: shipment.city,
    district: shipment.district,
    street: shipment.street,
    zip_code: shipment.zip_code,
  }

  const res: any = await $fetch(`/api/shipments/${shipment.id}/logistics`)
  logisticsNodes.value = res.data
}

const saveEdit = async () => {
  if (!selectedShipment.value) return

  try {
    await $fetch(`/api/shipments/${selectedShipment.value.id}`, {
      method: 'PUT',
      body: {
        fields: editForm.value,
        operator: user.value.fullName,
        operatorRole: user.value.role,
      },
    })
    success('保存成功')
    loadShipments()
  } catch (e) {
    error('保存失败')
  }
}

const saveAndVerify = async () => {
  await saveEdit()
  if (selectedShipment.value) {
    await verifyShipment(selectedShipment.value.id)
    selectedShipment.value = null
  }
}

const verifyShipment = async (id: number) => {
  try {
    await $fetch(`/api/shipments/${id}/verify`, {
      method: 'POST',
      body: { operator: user.value.fullName },
    })
    success('审核成功')
    loadShipments()
  } catch (e) {
    error('审核失败')
  }
}

const batchVerify = async () => {
  if (selectedIds.value.length === 0) return

  for (const id of selectedIds.value) {
    await verifyShipment(id)
  }
  selectedIds.value = []
}

const batchAddToPrint = async () => {
  if (selectedIds.value.length === 0) return

  try {
    await $fetch('/api/print-queue/add', {
      method: 'POST',
      body: { shipmentIds: selectedIds.value },
    })
    success('已加入打印队列')
    selectedIds.value = []
  } catch (e) {
    error('操作失败')
  }
}

const getConfidenceClass = (score: number) => {
  if (score >= 80) return 'confidence-high'
  if (score >= 50) return 'confidence-medium'
  return 'confidence-low'
}

const getStatusText = (status: string) => {
  const map: Record<string, string> = {
    pending: '待处理',
    cleaned: '已清洗',
    verified: '已审核',
    exception: '异常',
    printed: '已打印',
  }
  return map[status] || status
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(() => {
  loadShipments()
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  padding: 20px;
}

.modal {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-large {
  max-width: 900px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.modal-close {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #6b7280;
  line-height: 1;
}

.modal-body {
  padding: 24px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid #e5e7eb;
}

.mt-1 { margin-top: 4px; }
.mt-4 { margin-top: 16px; }
.mb-2 { margin-bottom: 8px; }
.mb-3 { margin-bottom: 12px; }
</style>
