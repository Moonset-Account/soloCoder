<template>
  <div>
    <div class="card">
      <h2 class="card-title">⚠️ 异常明细管理</h2>

      <div class="filter-bar">
        <div class="filter-item">
          <select v-model="filters.exception_type" class="form-select" @change="loadExceptions">
            <option value="">全部异常类型</option>
            <option value="严重异常">严重异常</option>
            <option value="轻微异常">轻微异常</option>
          </select>
        </div>
        <div class="filter-item">
          <input 
            v-model="filters.search" 
            class="form-input" 
            placeholder="搜索运单号/订单号..."
            @keyup.enter="loadExceptions"
          />
        </div>
        <button class="btn btn-secondary" @click="loadExceptions">🔍 搜索</button>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="shipments.length === 0" class="empty-state">
        <div class="empty-icon">✅</div>
        <div class="empty-title">暂无异常数据</div>
        <p>所有地址清洗正常</p>
      </div>

      <div v-else class="table-wrapper">
        <table class="table">
          <thead>
            <tr>
              <th>运单号</th>
              <th>订单号</th>
              <th>收件人</th>
              <th>原始地址</th>
              <th>异常类型</th>
              <th>异常说明</th>
              <th>置信度</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="shipment in shipments" :key="shipment.id">
              <td><strong>{{ shipment.tracking_number }}</strong></td>
              <td>{{ shipment.order_number }}</td>
              <td>{{ shipment.recipient_name }}</td>
              <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ shipment.original_address }}
              </td>
              <td>
                <span :class="shipment.exception_type === '严重异常' ? 'badge badge-danger' : 'badge badge-warning'">
                  {{ shipment.exception_type }}
                </span>
              </td>
              <td>{{ shipment.exception_note }}</td>
              <td>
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
                <button class="btn btn-sm btn-secondary" @click="handleException(shipment)">
                  🛠️ 处理异常
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="selectedShipment" class="modal-overlay" @click.self="selectedShipment = null">
      <div class="modal modal-large">
        <div class="modal-header">
          <h3>处理异常 - {{ selectedShipment.tracking_number }}</h3>
          <button class="modal-close" @click="selectedShipment = null">×</button>
        </div>
        <div class="modal-body">
          <div class="two-column">
            <div class="address-column">
              <div class="address-title">📄 原始地址</div>
              <div class="address-content">{{ selectedShipment.original_address }}</div>
              <div class="mt-4">
                <div class="text-sm font-medium mb-2">异常类型: {{ selectedShipment.exception_type }}</div>
                <div class="text-sm text-gray-500">异常说明: {{ selectedShipment.exception_note }}</div>
              </div>
            </div>
            <div class="address-column">
              <div class="address-title">✏️ 修正地址</div>
              <div class="form-group">
                <label class="form-label">国家 *</label>
                <input v-model="editForm.country" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">省份 *</label>
                <input v-model="editForm.province" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">城市 *</label>
                <input v-model="editForm.city" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">区县</label>
                <input v-model="editForm.district" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">详细街道 *</label>
                <input v-model="editForm.street" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">邮编</label>
                <input v-model="editForm.zip_code" class="form-input" />
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="selectedShipment = null">取消</button>
          <button class="btn btn-primary" @click="saveCorrection">💾 保存修正</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { user } = useAuth()
const { success, error } = useToast()

const loading = ref(false)
const shipments = ref<any[]>([])
const selectedShipment = ref<any>(null)

const filters = ref({
  exception_type: '',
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

const loadExceptions = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams({
      has_exception: 'true',
      ...filters.value,
    })
    const res: any = await $fetch(`/api/shipments?${params}`)
    shipments.value = res.data
  } catch (e) {
    error('加载数据失败')
  } finally {
    loading.value = false
  }
}

const handleException = (shipment: any) => {
  selectedShipment.value = shipment
  editForm.value = {
    country: shipment.country,
    province: shipment.province,
    city: shipment.city,
    district: shipment.district,
    street: shipment.street,
    zip_code: shipment.zip_code,
  }
}

const saveCorrection = async () => {
  if (!selectedShipment.value) return

  try {
    await $fetch(`/api/shipments/${selectedShipment.value.id}`, {
      method: 'PUT',
      body: {
        fields: {
          ...editForm.value,
          has_exception: 0,
          exception_type: '',
          exception_note: '',
        },
        operator: user.value.fullName,
        operatorRole: user.value.role,
      },
    })
    success('修正成功，异常已解除')
    selectedShipment.value = null
    loadExceptions()
  } catch (e) {
    error('保存失败')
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

onMounted(() => {
  loadExceptions()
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

.mt-4 { margin-top: 16px; }
</style>
