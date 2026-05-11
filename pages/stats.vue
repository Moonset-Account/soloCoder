<script setup lang="ts">
import type { DailyStats, Order, PrintTask, OrderStatus } from '~/types'

const authStore = useAuthStore()

onMounted(() => {
  if (!authStore.isAuthenticated) {
    navigateTo('/login')
    return
  }
  loadDailyStats()
  loadOrders()
  loadExceptionOrders()
  loadPrintHistory()
})

const dailyStats = ref<DailyStats | null>(null)
const statsLoading = ref(false)

const orders = ref<Order[]>([])
const ordersLoading = ref(false)
const ordersPage = ref(1)
const ordersTotal = ref(0)
const ordersPageSize = 15

const searchQuery = ref('')
const selectedStatus = ref<string>('all')
const dateFrom = ref<string>('')
const dateTo = ref<string>('')

const exceptionOrders = ref<Order[]>([])
const exceptionLoading = ref(false)

const printHistory = ref<PrintTask[]>([])
const printHistoryLoading = ref(false)

const selectedOrder = ref<Order | null>(null)
const showOrderDrawer = ref(false)

const activeTab = ref<'all' | 'exceptions' | 'print'>('all')

async function loadDailyStats() {
  statsLoading.value = true
  
  try {
    const result: any = await $fetch('/api/stats/daily', {
      headers: authStore.authHeaders
    })
    
    if (result && result.success) {
      dailyStats.value = result.data
    }
  } catch (e: any) {
    console.error('加载统计数据失败:', e)
  } finally {
    statsLoading.value = false
  }
}

async function loadOrders() {
  ordersLoading.value = true
  
  try {
    const query = new URLSearchParams({
      page: ordersPage.value.toString(),
      pageSize: ordersPageSize.toString(),
      sortBy: 'created_at',
      sortOrder: 'desc'
    })
    
    if (selectedStatus.value !== 'all') {
      query.append('status', selectedStatus.value)
    }
    
    if (searchQuery.value) {
      query.append('search', searchQuery.value)
    }
    
    if (dateFrom.value) {
      query.append('dateFrom', dateFrom.value)
    }
    
    if (dateTo.value) {
      query.append('dateTo', dateTo.value)
    }
    
    const result: any = await $fetch(`/api/orders?${query}`, {
      headers: authStore.authHeaders
    })
    
    if (result && result.success) {
      orders.value = result.data.items
      ordersTotal.value = result.data.total
    }
  } catch (e: any) {
    console.error('加载订单失败:', e)
  } finally {
    ordersLoading.value = false
  }
}

async function loadExceptionOrders() {
  exceptionLoading.value = true
  
  try {
    const query = new URLSearchParams({
      page: '1',
      pageSize: '20',
      status: 'exception',
      sortBy: 'created_at',
      sortOrder: 'desc'
    })
    
    const result: any = await $fetch(`/api/orders?${query}`, {
      headers: authStore.authHeaders
    })
    
    if (result && result.success) {
      exceptionOrders.value = result.data.items
    }
  } catch (e: any) {
    console.error('加载异常订单失败:', e)
  } finally {
    exceptionLoading.value = false
  }
}

async function loadPrintHistory() {
  printHistoryLoading.value = true
  
  try {
    const query = new URLSearchParams({
      page: '1',
      pageSize: '20',
      status: 'printed,failed',
      sortBy: 'created_at',
      sortOrder: 'desc'
    })
    
    const result: any = await $fetch(`/api/print?${query}`, {
      headers: authStore.authHeaders
    })
    
    if (result && result.success) {
      printHistory.value = result.data.items
    }
  } catch (e: any) {
    console.error('加载打印历史失败:', e)
  } finally {
    printHistoryLoading.value = false
  }
}

function applyFilters() {
  ordersPage.value = 1
  loadOrders()
}

function resetFilters() {
  searchQuery.value = ''
  selectedStatus.value = 'all'
  dateFrom.value = ''
  dateTo.value = ''
  ordersPage.value = 1
  loadOrders()
}

function openOrderDetail(order: Order) {
  selectedOrder.value = order
  showOrderDrawer.value = true
}

const statusOptions = [
  { value: 'all', label: '全部状态' },
  { value: 'weighing', label: '称重中' },
  { value: 'locked', label: '已锁定' },
  { value: 'printed', label: '已打印' },
  { value: 'completed', label: '已完成' },
  { value: 'exception', label: '异常' }
]

const batchCompleteVisible = ref(false)
const batchCompleteIds = ref<number[]>([])

function toggleBatchSelect(id: number) {
  const index = batchCompleteIds.value.indexOf(id)
  if (index === -1) {
    batchCompleteIds.value.push(id)
  } else {
    batchCompleteIds.value.splice(index, 1)
  }
}

function selectAllForBatch() {
  const allIds = orders.value.filter(o => o.status === 'printed').map(o => o.id)
  if (batchCompleteIds.value.length === allIds.length) {
    batchCompleteIds.value = []
  } else {
    batchCompleteIds.value = allIds
  }
}

async function handleBatchComplete() {
  if (batchCompleteIds.value.length === 0) {
    alert('请先选择要完成的订单')
    return
  }
  
  if (!confirm(`确定要批量完成 ${batchCompleteIds.value.length} 个订单吗？`)) {
    return
  }
  
  try {
    const result: any = await $fetch('/api/orders/batch-status', {
      method: 'PUT',
      headers: authStore.authHeaders,
      body: {
        ids: batchCompleteIds.value,
        status: 'completed'
      }
    })
    
    if (result && result.success) {
      batchCompleteIds.value = []
      await loadOrders()
      await loadDailyStats()
      batchCompleteVisible.value = false
    }
  } catch (e: any) {
    alert(e.data?.message || '批量操作失败')
  }
}

async function handleLockOrder(id: number) {
  await updateOrderStatus(id, 'locked')
}

async function handleCompleteOrder(id: number) {
  await updateOrderStatus(id, 'completed')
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
      await loadDailyStats()
      if (status === 'exception') {
        await loadExceptionOrders()
      }
    }
  } catch (e: any) {
    alert(e.data?.message || '操作失败')
  }
}
</script>

<template>
  <div class="p-4 md:p-8">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-800">统计查询</h1>
      <p class="text-gray-500 mt-1">当日出货统计、异常单回查、历史记录</p>
    </div>
    
    <div v-if="dailyStats" class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-6">
      <div class="card p-4">
        <p class="text-sm text-gray-500">今日订单</p>
        <p class="text-2xl font-bold text-gray-800 mt-1">{{ dailyStats.totalOrders }}</p>
      </div>
      <div class="card p-4">
        <p class="text-sm text-gray-500">总重量</p>
        <p class="text-2xl font-bold text-gray-800 mt-1">{{ formatWeight(dailyStats.totalWeight) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-sm text-gray-500">总金额</p>
        <p class="text-2xl font-bold text-primary-600 mt-1">{{ formatCurrency(dailyStats.totalAmount) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-sm text-gray-500">已锁定</p>
        <p class="text-2xl font-bold text-yellow-600 mt-1">{{ dailyStats.lockedCount }}</p>
      </div>
      <div class="card p-4">
        <p class="text-sm text-gray-500">异常</p>
        <p class="text-2xl font-bold" :class="dailyStats.exceptionCount > 0 ? 'text-red-600' : 'text-gray-800'">
          {{ dailyStats.exceptionCount }}
        </p>
      </div>
    </div>
    
    <div class="card mb-6">
      <div class="border-b border-gray-200">
        <div class="flex">
          <button
            @click="activeTab = 'all'"
            class="px-6 py-4 text-sm font-medium"
            :class="activeTab === 'all' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'"
          >
            历史记录
          </button>
          <button
            @click="activeTab = 'exceptions'"
            class="px-6 py-4 text-sm font-medium"
            :class="activeTab === 'exceptions' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'"
          >
            异常单
          </button>
          <button
            @click="activeTab = 'print'"
            class="px-6 py-4 text-sm font-medium"
            :class="activeTab === 'print' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'"
          >
            打印记录
          </button>
        </div>
      </div>
      
      <div class="p-4">
        <div v-if="activeTab === 'all'">
          <div class="flex flex-wrap gap-4 mb-4 items-end">
            <div class="flex-1 min-w-48">
              <label class="block text-sm text-gray-600 mb-1">搜索</label>
              <input
                v-model="searchQuery"
                type="text"
                class="input-field"
                placeholder="订单号、操作员、产品名..."
                @keyup.enter="applyFilters"
              />
            </div>
            <div class="w-36">
              <label class="block text-sm text-gray-600 mb-1">状态</label>
              <select v-model="selectedStatus" class="input-field">
                <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </div>
            <div class="w-36">
              <label class="block text-sm text-gray-600 mb-1">开始日期</label>
              <input v-model="dateFrom" type="date" class="input-field" />
            </div>
            <div class="w-36">
              <label class="block text-sm text-gray-600 mb-1">结束日期</label>
              <input v-model="dateTo" type="date" class="input-field" />
            </div>
            <button @click="applyFilters" class="btn-primary">
              筛选
            </button>
            <button @click="resetFilters" class="btn-secondary">
              重置
            </button>
            <button
              v-if="authStore.isAdmin"
              @click="batchCompleteVisible = !batchCompleteVisible"
              class="btn-secondary"
            >
              {{ batchCompleteVisible ? '取消批量' : '批量完成' }}
            </button>
          </div>
          
          <div v-if="ordersLoading" class="text-center py-12 text-gray-500">
            加载中...
          </div>
          
          <div v-else-if="orders.length === 0" class="text-center py-12 text-gray-500">
            暂无数据
          </div>
          
          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="bg-gray-50 text-left">
                  <th v-if="batchCompleteVisible" class="px-3 py-2 w-10">
                    <input
                      type="checkbox"
                      :checked="batchCompleteIds.length === orders.filter(o => o.status === 'printed').length"
                      @change="selectAllForBatch"
                    />
                  </th>
                  <th class="px-3 py-2">订单号</th>
                  <th class="px-3 py-2">规格</th>
                  <th class="px-3 py-2">重量</th>
                  <th class="px-3 py-2">件数</th>
                  <th class="px-3 py-2">金额</th>
                  <th class="px-3 py-2">状态</th>
                  <th class="px-3 py-2">操作员</th>
                  <th class="px-3 py-2">时间</th>
                  <th class="px-3 py-2">操作</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-for="order in orders" :key="order.id" class="hover:bg-gray-50">
                  <td v-if="batchCompleteVisible" class="px-3 py-2">
                    <input
                      v-if="order.status === 'printed'"
                      type="checkbox"
                      :checked="batchCompleteIds.includes(order.id)"
                      @change="toggleBatchSelect(order.id)"
                    />
                  </td>
                  <td class="px-3 py-2 font-medium">{{ order.orderNo }}</td>
                  <td class="px-3 py-2 text-gray-600 truncate max-w-32" :title="order.specName">
                    {{ order.specName }}
                  </td>
                  <td class="px-3 py-2">{{ formatWeight(order.totalWeight) }}</td>
                  <td class="px-3 py-2">{{ order.actualCount }}</td>
                  <td class="px-3 py-2 font-medium">{{ formatCurrency(order.totalAmount) }}</td>
                  <td class="px-3 py-2">
                    <span class="badge" :class="getOrderStatusClass(order.status)">
                      {{ getOrderStatusText(order.status) }}
                    </span>
                  </td>
                  <td class="px-3 py-2 text-gray-500">{{ order.operatorName }}</td>
                  <td class="px-3 py-2 text-gray-500">{{ formatDateTime(order.createdAt) }}</td>
                  <td class="px-3 py-2">
                    <button
                      @click="openOrderDetail(order)"
                      class="text-primary-600 hover:text-primary-800"
                    >
                      查看
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div v-if="batchCompleteVisible && batchCompleteIds.length > 0" class="mt-4 p-3 bg-primary-50 rounded-lg flex items-center justify-between">
            <span>已选择 {{ batchCompleteIds.length }} 个订单</span>
            <button @click="handleBatchComplete" class="btn-primary">
              批量完成
            </button>
          </div>
          
          <div v-if="ordersTotal > ordersPageSize" class="mt-4 flex justify-center items-center gap-2">
            <button
              v-if="ordersPage > 1"
              @click="ordersPage--; loadOrders()"
              class="btn-secondary text-sm"
            >
              上一页
            </button>
            <span class="text-gray-600">
              第 {{ ordersPage }} 页 / 共 {{ Math.ceil(ordersTotal / ordersPageSize) }} 页
            </span>
            <button
              v-if="ordersPage < Math.ceil(ordersTotal / ordersPageSize)"
              @click="ordersPage++; loadOrders()"
              class="btn-secondary text-sm"
            >
              下一页
            </button>
          </div>
        </div>
        
        <div v-else-if="activeTab === 'exceptions'">
          <div v-if="exceptionLoading" class="text-center py-12 text-gray-500">
            加载中...
          </div>
          
          <div v-else-if="exceptionOrders.length === 0" class="text-center py-12 text-gray-500">
            暂无异常订单
          </div>
          
          <div v-else class="space-y-4">
            <div
              v-for="order in exceptionOrders"
              :key="order.id"
              class="border border-red-200 rounded-lg p-4 bg-red-50"
            >
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <div class="flex items-center gap-3 mb-2">
                    <span class="font-medium">{{ order.orderNo }}</span>
                    <span class="badge badge-danger">{{ getOrderStatusText(order.status) }}</span>
                    <span class="text-sm text-gray-500">{{ formatDateTime(order.createdAt) }}</span>
                  </div>
                  <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span class="text-gray-500">规格：</span>
                      {{ order.specName }}
                    </div>
                    <div>
                      <span class="text-gray-500">重量：</span>
                      {{ formatWeight(order.totalWeight) }}
                    </div>
                    <div>
                      <span class="text-gray-500">件数：</span>
                      {{ order.actualCount }}
                    </div>
                    <div>
                      <span class="text-gray-500">金额：</span>
                      {{ formatCurrency(order.totalAmount) }}
                    </div>
                  </div>
                  <div v-if="order.exceptionReason" class="mt-3 p-3 bg-white rounded border border-red-200">
                    <p class="text-sm font-medium text-red-700 mb-1">异常原因：</p>
                    <p class="text-sm text-gray-700">{{ order.exceptionReason }}</p>
                  </div>
                </div>
                <button
                  @click="openOrderDetail(order)"
                  class="text-primary-600 hover:text-primary-800 text-sm ml-4"
                >
                  查看详情
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <div v-else-if="activeTab === 'print'">
          <div v-if="printHistoryLoading" class="text-center py-12 text-gray-500">
            加载中...
          </div>
          
          <div v-else-if="printHistory.length === 0" class="text-center py-12 text-gray-500">
            暂无打印记录
          </div>
          
          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="bg-gray-50 text-left">
                  <th class="px-3 py-2">订单号</th>
                  <th class="px-3 py-2">打印次数</th>
                  <th class="px-3 py-2">补打次数</th>
                  <th class="px-3 py-2">状态</th>
                  <th class="px-3 py-2">最后打印</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-for="task in printHistory" :key="task.id" class="hover:bg-gray-50">
                  <td class="px-3 py-2 font-medium">{{ task.orderNo }}</td>
                  <td class="px-3 py-2">{{ task.printCount }}</td>
                  <td class="px-3 py-2">
                    <span v-if="task.reprintCount > 0" class="text-orange-600">{{ task.reprintCount }}</span>
                    <span v-else class="text-gray-400">-</span>
                  </td>
                  <td class="px-3 py-2">
                    <span class="badge" :class="getPrintStatusClass(task.status)">
                      {{ getPrintStatusText(task.status) }}
                    </span>
                  </td>
                  <td class="px-3 py-2 text-gray-500">{{ formatDateTime(task.lastPrintedAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
    
    <OrderDrawer
      :order="selectedOrder"
      :visible="showOrderDrawer"
      @close="showOrderDrawer = false"
      @lock="handleLockOrder"
      @print="() => {}"
      @complete="handleCompleteOrder"
      @exception="() => {}"
    />
  </div>
</template>
