<template>
  <div>
    <div class="card">
      <h2 class="card-title">🖨️ 打印队列管理</h2>

      <div class="filter-bar">
        <div class="filter-item">
          <select v-model="filters.status" class="form-select" @change="loadQueue">
            <option value="">全部状态</option>
            <option value="pending">待打印</option>
            <option value="printing">打印中</option>
            <option value="printed">已打印</option>
            <option value="failed">打印失败</option>
          </select>
        </div>
        <button class="btn btn-primary" @click="batchPrint" :disabled="selectedIds.length === 0">
          🖨️ 批量打印 ({{ selectedIds.length }})
        </button>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="printQueue.length === 0" class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-title">打印队列为空</div>
        <p>在批量处理页面选择运单加入打印队列</p>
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
              <th>收件人</th>
              <th>清洗后地址</th>
              <th>打印次数</th>
              <th>状态</th>
              <th>最后打印时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in printQueue" :key="item.id">
              <td>
                <input 
                  type="checkbox" 
                  :checked="selectedIds.includes(item.id)"
                  @change="toggleSelect(item.id)"
                />
              </td>
              <td><strong>{{ item.tracking_number }}</strong></td>
              <td>{{ item.recipient_name }}</td>
              <td style="max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ item.cleaned_address }}
              </td>
              <td>{{ item.print_count }}</td>
              <td>
                <span :class="['badge', `status-${item.status}`]">
                  {{ getStatusText(item.status) }}
                </span>
              </td>
              <td class="text-sm text-gray-500">{{ item.last_printed_at ? formatDate(item.last_printed_at) : '-' }}</td>
              <td>
                <div class="flex gap-2">
                  <button class="btn btn-sm btn-primary" @click="printItem(item)">
                    🖨️ 打印
                  </button>
                  <button v-if="item.print_count > 0" class="btn btn-sm btn-secondary" @click="reprintItem(item)">
                    🔄 补打
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h2 class="card-title">📜 打印状态回溯</h2>
      <div class="grid grid-cols-4 gap-4">
        <div class="stat-card">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">总打印任务</div>
        </div>
        <div class="stat-card" style="background: #dbeafe; color: #1e40af;">
          <div class="stat-value">{{ stats.pending }}</div>
          <div class="stat-label">待打印</div>
        </div>
        <div class="stat-card" style="background: #d1fae5; color: #065f46;">
          <div class="stat-value">{{ stats.printed }}</div>
          <div class="stat-label">已打印</div>
        </div>
        <div class="stat-card" style="background: #fef3c7; color: #92400e;">
          <div class="stat-value">{{ stats.reprint }}</div>
          <div class="stat-label">补打次数</div>
        </div>
      </div>
    </div>

    <div v-if="showReprintModal" class="modal-overlay" @click.self="showReprintModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>补打面单</h3>
          <button class="modal-close" @click="showReprintModal = false">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">运单号</label>
            <input v-model="reprintForm.tracking_number" class="form-input" disabled />
          </div>
          <div class="form-group">
            <label class="form-label">补打原因 *</label>
            <select v-model="reprintForm.reason" class="form-select">
              <option value="">请选择原因</option>
              <option value="面单模糊">面单模糊</option>
              <option value="打印不全">打印不全</option>
              <option value="面单损坏">面单损坏</option>
              <option value="客户要求重打">客户要求重打</option>
              <option value="其他原因">其他原因</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showReprintModal = false">取消</button>
          <button class="btn btn-primary" @click="confirmReprint">确认补打</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { user } = useAuth()
const { success, error } = useToast()

const loading = ref(false)
const printQueue = ref<any[]>([])
const selectedIds = ref<number[]>([])
const showReprintModal = ref(false)
const currentReprintItem = ref<any>(null)

const filters = ref({
  status: '',
})

const reprintForm = ref({
  tracking_number: '',
  reason: '',
})

const stats = computed(() => {
  const total = printQueue.value.length
  const pending = printQueue.value.filter(i => i.status === 'pending').length
  const printed = printQueue.value.filter(i => i.status === 'printed').length
  const reprint = printQueue.value.reduce((sum, i) => sum + (i.print_count > 1 ? i.print_count - 1 : 0), 0)
  return { total, pending, printed, reprint }
})

const isAllSelected = computed(() => {
  return printQueue.value.length > 0 && selectedIds.value.length === printQueue.value.length
})

const loadQueue = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams(filters.value)
    const res: any = await $fetch(`/api/print-queue?${params}`)
    printQueue.value = res.data
  } catch (e) {
    error('加载数据失败')
  } finally {
    loading.value = false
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
    selectedIds.value = printQueue.value.map(i => i.id)
  }
}

const printItem = async (item: any) => {
  try {
    await $fetch(`/api/print-queue/${item.id}/print`, {
      method: 'POST',
      body: { operator: user.value.fullName },
    })
    success('打印成功')
    loadQueue()
  } catch (e) {
    error('打印失败')
  }
}

const reprintItem = (item: any) => {
  currentReprintItem.value = item
  reprintForm.value.tracking_number = item.tracking_number
  reprintForm.value.reason = ''
  showReprintModal.value = true
}

const confirmReprint = async () => {
  if (!reprintForm.value.reason) {
    error('请选择补打原因')
    return
  }

  if (!currentReprintItem.value) return

  try {
    await $fetch(`/api/print-queue/${currentReprintItem.value.id}/print`, {
      method: 'POST',
      body: {
        operator: user.value.fullName,
        isReprint: true,
        reprintReason: reprintForm.value.reason,
      },
    })
    success('补打成功')
    showReprintModal.value = false
    loadQueue()
  } catch (e) {
    error('补打失败')
  }
}

const batchPrint = async () => {
  if (selectedIds.value.length === 0) return

  for (const id of selectedIds.value) {
    try {
      await $fetch(`/api/print-queue/${id}/print`, {
        method: 'POST',
        body: { operator: user.value.fullName },
      })
    } catch (e) {
      // Continue with next
    }
  }

  success(`已打印 ${selectedIds.value.length} 个面单`)
  selectedIds.value = []
  loadQueue()
}

const getStatusText = (status: string) => {
  const map: Record<string, string> = {
    pending: '待打印',
    printing: '打印中',
    printed: '已打印',
    failed: '打印失败',
  }
  return map[status] || status
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(() => {
  loadQueue()
})
</script>

<style scoped>
.grid {
  display: grid;
}

.grid-cols-4 {
  grid-template-columns: repeat(4, 1fr);
}

.gap-4 {
  gap: 16px;
}

.stat-card {
  background: #f8fafc;
  padding: 20px;
  border-radius: 12px;
  text-align: center;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #6b7280;
}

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
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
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

@media (max-width: 768px) {
  .grid-cols-4 {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
