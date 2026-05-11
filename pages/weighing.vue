<script setup lang="ts">
import type { ProductSpec, Order, PrintTask } from '~/types'

const authStore = useAuthStore()

onMounted(() => {
  if (!authStore.isAuthenticated) {
    navigateTo('/login')
    return
  }
  loadSpecs()
  loadOrders()
  loadPrintTasks()
})

const specs = ref<ProductSpec[]>([])
const selectedSpecId = ref<number | null>(null)
const totalWeight = ref<number>(0)
const actualCount = ref<number | null>(null)
const calculatedValues = ref<{
  calculatedCount: number
  actualCount: number
  deviation: number
  unitPrice: number
  totalAmount: number
} | null>(null)

const formErrors = ref<string[]>([])
const submitting = ref(false)
const successMessage = ref('')

const orders = ref<Order[]>([])
const ordersLoading = ref(false)
const ordersPage = ref(1)
const ordersTotal = ref(0)
const ordersPageSize = 10

const printTasks = ref<PrintTask[]>([])
const printLoading = ref(false)

const selectedOrder = ref<Order | null>(null)
const showOrderDrawer = ref(false)

const exceptionModalVisible = ref(false)
const exceptionReason = ref('')
const exceptionOrderId = ref<number | null>(null)

async function loadSpecs() {
  try {
    const result: any = await $fetch('/api/specs?active=true', {
      headers: authStore.authHeaders
    })
    
    if (result && result.success) {
      specs.value = result.data
    }
  } catch (e) {
    console.error('加载规格失败:', e)
  }
}

watch([selectedSpecId, totalWeight, actualCount], () => {
  if (selectedSpecId.value && totalWeight.value > 0) {
    const spec = specs.value.find(s => s.id === selectedSpecId.value)
    if (spec) {
      const calculatedCount = Math.round(totalWeight.value / spec.unitWeight)
      const finalCount = actualCount.value ?? calculatedCount
      calculatedValues.value = {
        calculatedCount,
        actualCount: finalCount,
        deviation: totalWeight.value - (finalCount * spec.unitWeight),
        unitPrice: spec.unitPrice,
        totalAmount: finalCount * spec.unitPrice
      }
    }
  } else {
    calculatedValues.value = null
  }
})

async function handleSubmit() {
  formErrors.value = []
  successMessage.value = ''
  
  if (!selectedSpecId.value) {
    formErrors.value.push('请选择产品规格')
    return
  }
  
  if (!totalWeight.value || totalWeight.value <= 0) {
    formErrors.value.push('总重量必须大于0')
    return
  }
  
  if (actualCount.value !== null && actualCount.value <= 0) {
    formErrors.value.push('实际件数必须大于0')
    return
  }
  
  submitting.value = true
  
  try {
    const body: any = {
      specId: selectedSpecId.value,
      totalWeight: totalWeight.value
    }
    
    if (actualCount.value !== null) {
      body.actualCount = actualCount.value
    }
    
    const result: any = await $fetch('/api/orders', {
      method: 'POST',
      headers: authStore.authHeaders,
      body
    })
    
    if (result && result.success) {
      successMessage.value = '称重记录已创建！'
      
      totalWeight.value = 0
      actualCount.value = null
      calculatedValues.value = null
      
      setTimeout(() => {
        successMessage.value = ''
      }, 3000)
      
      await loadOrders()
    }
  } catch (e: any) {
    formErrors.value.push(e.data?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

async function loadOrders() {
  ordersLoading.value = true
  
  try {
    const query = new URLSearchParams({
      page: ordersPage.value.toString(),
      pageSize: ordersPageSize.toString(),
      status: 'weighing,locked,printed',
      sortBy: 'created_at',
      sortOrder: 'desc'
    })
    
    const result: any = await $fetch(`/api/orders?${query}`, {
      headers: authStore.authHeaders
    })
    
    if (result && result.success) {
      orders.value = result.data.items
      ordersTotal.value = result.data.total
    }
  } catch (e) {
    console.error('加载订单失败:', e)
  } finally {
    ordersLoading.value = false
  }
}

async function loadPrintTasks() {
  printLoading.value = true
  
  try {
    const query = new URLSearchParams({
      page: '1',
      pageSize: '20',
      status: 'pending,printing'
    })
    
    const result: any = await $fetch(`/api/print?${query}`, {
      headers: authStore.authHeaders
    })
    
    if (result && result.success) {
      printTasks.value = result.data.items
    }
  } catch (e) {
    console.error('加载打印任务失败:', e)
  } finally {
    printLoading.value = false
  }
}

function openOrderDetail(order: Order) {
  selectedOrder.value = order
  showOrderDrawer.value = true
}

async function handleLockOrder(id: number) {
  await updateOrderStatus(id, 'locked')
}

async function handlePrintOrder(id: number) {
  try {
    const result: any = await $fetch('/api/print', {
      method: 'POST',
      headers: authStore.authHeaders,
      body: { orderId: id }
    })
    
    if (result && result.success) {
      successMessage.value = result.message || '打印任务已创建'
      setTimeout(() => { successMessage.value = '' }, 3000)
      
      showOrderDrawer.value = false
      await loadOrders()
      await loadPrintTasks()
    }
  } catch (e: any) {
    alert(e.data?.message || '打印失败')
  }
}

async function handleCompleteOrder(id: number) {
  await updateOrderStatus(id, 'completed')
}

function openExceptionModal(id: number) {
  exceptionOrderId.value = id
  exceptionReason.value = ''
  exceptionModalVisible.value = true
}

async function handleExceptionSubmit() {
  if (!exceptionReason.value.trim()) {
    alert('请填写异常原因')
    return
  }
  
  if (exceptionOrderId.value) {
    await updateOrderStatus(exceptionOrderId.value, 'exception', exceptionReason.value)
    exceptionModalVisible.value = false
  }
}

async function updateOrderStatus(id: number, status: string, reason?: string) {
  try {
    const result: any = await $fetch(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: authStore.authHeaders,
      body: { status, reason }
    })
    
    if (result && result.success) {
      showOrderDrawer.value = false
      await loadOrders()
      
      successMessage.value = '操作成功'
      setTimeout(() => { successMessage.value = '' }, 3000)
    }
  } catch (e: any) {
    alert(e.data?.message || '操作失败')
  }
}

const selectedOrders = ref<number[]>([])

function toggleOrderSelection(id: number) {
  const index = selectedOrders.value.indexOf(id)
  if (index === -1) {
    selectedOrders.value.push(id)
  } else {
    selectedOrders.value.splice(index, 1)
  }
}

function selectAllOrders() {
  const allIds = orders.value.filter(o => o.status === 'weighing').map(o => o.id)
  if (selectedOrders.value.length === allIds.length) {
    selectedOrders.value = []
  } else {
    selectedOrders.value = allIds
  }
}

async function batchLock() {
  if (selectedOrders.value.length === 0) {
    alert('请先选择要锁定的订单')
    return
  }
  
  if (!confirm(`确定要批量锁定 ${selectedOrders.value.length} 个订单吗？`)) {
    return
  }
  
  try {
    const result: any = await $fetch('/api/orders/batch-status', {
      method: 'PUT',
      headers: authStore.authHeaders,
      body: {
        ids: selectedOrders.value,
        status: 'locked'
      }
    })
    
    if (result && result.success) {
      successMessage.value = result.message
      setTimeout(() => { successMessage.value = '' }, 3000)
      
      selectedOrders.value = []
      await loadOrders()
    }
  } catch (e: any) {
    alert(e.data?.message || '批量锁定失败')
  }
}
</script>

<template>
  <div class="p-4 md:p-8">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-800">称重录入</h1>
      <p class="text-gray-500 mt-1">录入称重数据，选择规格，生成订单并打印标签</p>
    </div>
    
    <div v-if="successMessage" class="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
      {{ successMessage }}
    </div>
    
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-1">
        <div class="card p-6">
          <h2 class="text-lg font-semibold text-gray-800 mb-4">新建称重记录</h2>
          
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">产品规格</label>
              <select
                v-model="selectedSpecId"
                class="input-field"
              >
                <option :value="null">请选择规格</option>
                <option
                  v-for="spec in specs"
                  :key="spec.id"
                  :value="spec.id"
                >
                  {{ spec.name }} - {{ spec.specName }} ({{ spec.unitWeight }}kg/件)
                </option>
              </select>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">总重量 (kg)</label>
              <input
                v-model.number="totalWeight"
                type="number"
                step="0.01"
                min="0"
                class="input-field"
                placeholder="请输入总重量"
              />
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">实际件数 (可选，留空自动计算)</label>
              <input
                v-model.number="actualCount"
                type="number"
                min="0"
                class="input-field"
                placeholder="自动计算"
              />
            </div>
            
            <div v-if="calculatedValues" class="p-4 bg-primary-50 rounded-lg space-y-2">
              <div class="flex justify-between text-sm">
                <span class="text-gray-600">计算件数</span>
                <span>{{ calculatedValues.calculatedCount }} 件</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-600">偏差</span>
                <span :class="Math.abs(calculatedValues.deviation) > 0.5 ? 'text-red-600 font-medium' : ''">
                  {{ formatWeight(calculatedValues.deviation) }}
                </span>
              </div>
              <div class="flex justify-between text-lg font-bold text-primary-700 pt-2 border-t border-primary-200">
                <span>总金额</span>
                <span>{{ formatCurrency(calculatedValues.totalAmount) }}</span>
              </div>
            </div>
            
            <div v-if="formErrors.length > 0" class="p-4 bg-red-50 border border-red-200 rounded-lg">
              <ul class="text-red-600 text-sm space-y-1">
                <li v-for="err in formErrors" :key="err">• {{ err }}</li>
              </ul>
            </div>
            
            <button
              @click="handleSubmit"
              class="btn-primary w-full"
              :disabled="submitting || !calculatedValues"
            >
              <span v-if="submitting">提交中...</span>
              <span v-else>创建订单</span>
            </button>
          </div>
        </div>
        
        <div class="card p-6 mt-6">
          <h2 class="text-lg font-semibold text-gray-800 mb-4">打印队列</h2>
          
          <div v-if="printLoading" class="text-center py-8 text-gray-500">
            加载中...
          </div>
          
          <div v-else-if="printTasks.length === 0" class="text-center py-8 text-gray-500">
            暂无待打印任务
          </div>
          
          <div v-else class="space-y-3">
            <div
              v-for="task in printTasks"
              :key="task.id"
              class="p-3 border border-gray-200 rounded-lg hover:border-primary-300 transition-colors"
            >
              <div class="flex items-center justify-between">
                <div>
                  <p class="font-medium text-sm">{{ task.orderNo }}</p>
                  <p class="text-xs text-gray-500">{{ formatDateTime(task.createdAt) }}</p>
                </div>
                <span class="badge" :class="getPrintStatusClass(task.status)">
                  {{ getPrintStatusText(task.status) }}
                </span>
              </div>
              <div v-if="task.reprintCount > 0" class="text-xs text-orange-600 mt-1">
                已补打 {{ task.reprintCount }} 次
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="lg:col-span-2">
        <div class="card">
          <div class="p-4 border-b border-gray-200 flex items-center justify-between">
            <h2 class="text-lg font-semibold text-gray-800">待处理订单</h2>
            <div class="flex gap-2">
              <button
                v-if="authStore.isAdmin && selectedOrders.length > 0"
                @click="batchLock"
                class="btn-secondary text-sm"
              >
                批量锁定 ({{ selectedOrders.length }})
              </button>
            </div>
          </div>
          
          <div v-if="ordersLoading" class="p-8 text-center text-gray-500">
            加载中...
          </div>
          
          <div v-else-if="orders.length === 0" class="p-8 text-center text-gray-500">
            暂无订单
          </div>
          
          <div v-else class="divide-y divide-gray-100">
            <div class="p-3 bg-gray-50 flex items-center text-sm text-gray-600">
              <div class="w-8 pr-2">
                <input
                  type="checkbox"
                  :checked="selectedOrders.length === orders.filter(o => o.status === 'weighing').length && orders.filter(o => o.status === 'weighing').length > 0"
                  @change="selectAllOrders"
                />
              </div>
              <div class="flex-1">订单号</div>
              <div class="w-24">规格</div>
              <div class="w-24">重量</div>
              <div class="w-20">件数</div>
              <div class="w-24">金额</div>
              <div class="w-20">状态</div>
              <div class="w-24 hidden md:block">操作员</div>
              <div class="w-20"></div>
            </div>
            
            <div
              v-for="order in orders"
              :key="order.id"
              class="p-3 flex items-center hover:bg-gray-50 transition-colors"
            >
              <div class="w-8 pr-2">
                <input
                  v-if="order.status === 'weighing' && authStore.isAdmin"
                  type="checkbox"
                  :checked="selectedOrders.includes(order.id)"
                  @change="toggleOrderSelection(order.id)"
                />
              </div>
              <div class="flex-1 font-medium text-sm">{{ order.orderNo }}</div>
              <div class="w-24 text-sm text-gray-600 truncate">{{ order.specName }}</div>
              <div class="w-24 text-sm">{{ formatWeight(order.totalWeight) }}</div>
              <div class="w-20 text-sm">{{ order.actualCount }}</div>
              <div class="w-24 text-sm font-medium">{{ formatCurrency(order.totalAmount) }}</div>
              <div class="w-20">
                <span class="badge" :class="getOrderStatusClass(order.status)">
                  {{ getOrderStatusText(order.status) }}
                </span>
              </div>
              <div class="w-24 text-sm text-gray-500 hidden md:block">{{ order.operatorName }}</div>
              <div class="w-20">
                <button
                  @click="openOrderDetail(order)"
                  class="text-primary-600 hover:text-primary-800 text-sm"
                >
                  查看
                </button>
              </div>
            </div>
          </div>
          
          <div v-if="ordersTotal > ordersPageSize" class="p-4 border-t border-gray-200 flex justify-center">
            <button
              v-if="ordersPage > 1"
              @click="ordersPage--; loadOrders()"
              class="btn-secondary mr-2"
            >
              上一页
            </button>
            <span class="py-2 px-4 text-gray-600">
              第 {{ ordersPage }} 页 / 共 {{ Math.ceil(ordersTotal / ordersPageSize) }} 页
            </span>
            <button
              v-if="ordersPage < Math.ceil(ordersTotal / ordersPageSize)"
              @click="ordersPage++; loadOrders()"
              class="btn-secondary ml-2"
            >
              下一页
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <OrderDrawer
      :order="selectedOrder"
      :visible="showOrderDrawer"
      @close="showOrderDrawer = false"
      @lock="handleLockOrder"
      @print="handlePrintOrder"
      @complete="handleCompleteOrder"
      @exception="openExceptionModal"
    />
    
    <Teleport to="body">
      <div
        v-if="exceptionModalVisible"
        class="fixed inset-0 z-50 flex items-center justify-center"
      >
        <div class="absolute inset-0 bg-black/40" @click="exceptionModalVisible = false"></div>
        <div class="relative bg-white rounded-xl p-6 w-full max-w-md mx-4 animate-slide-in-up">
          <h3 class="text-lg font-semibold text-gray-800 mb-4">标记为异常</h3>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">异常原因</label>
            <textarea
              v-model="exceptionReason"
              rows="4"
              class="input-field"
              placeholder="请描述异常原因..."
            ></textarea>
          </div>
          <div class="flex justify-end gap-2">
            <button
              @click="exceptionModalVisible = false"
              class="btn-secondary"
            >
              取消
            </button>
            <button
              @click="handleExceptionSubmit"
              class="btn-danger"
            >
              确认异常
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
