<script setup lang="ts">
import type { Order } from '~/types'

const props = defineProps<{
  order: Order | null
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'lock', id: number): void
  (e: 'print', id: number): void
  (e: 'complete', id: number): void
  (e: 'exception', id: number): void
}>()

const authStore = useAuthStore()

function canLock(status: string) {
  return status === 'weighing'
}

function canPrint(status: string) {
  return status === 'locked'
}

function canComplete(status: string) {
  return status === 'printed'
}

function canSetException(status: string) {
  return status !== 'completed'
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="visible"
        class="fixed inset-0 z-50 flex justify-end"
      >
        <div
          class="absolute inset-0 bg-black/40"
          @click="emit('close')"
        ></div>
        
        <div class="relative w-full max-w-lg bg-white shadow-2xl overflow-y-auto animate-slide-in-right">
          <div v-if="order" class="h-full flex flex-col">
            <div class="sticky top-0 bg-white border-b border-gray-200 p-6">
              <div class="flex items-center justify-between">
                <h2 class="text-xl font-bold text-gray-800">订单详情</h2>
                <button
                  @click="emit('close')"
                  class="p-2 hover:bg-gray-100 rounded-full"
                >
                  ✕
                </button>
              </div>
              <div class="mt-2">
                <span class="text-sm text-gray-500">{{ order.orderNo }}</span>
                <span class="ml-3">
                  <span class="badge" :class="getOrderStatusClass(order.status)">
                    {{ getOrderStatusText(order.status) }}
                  </span>
                </span>
              </div>
            </div>
            
            <div class="flex-1 p-6 space-y-6">
              <div>
                <h3 class="text-sm font-medium text-gray-500 mb-3">产品信息</h3>
                <div class="card p-4 space-y-2">
                  <div class="flex justify-between">
                    <span class="text-gray-500">规格</span>
                    <span class="font-medium">{{ order.specName }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">单件重量</span>
                    <span>{{ order.spec?.unitWeight ? formatWeight(order.spec.unitWeight) : '-' }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">单价</span>
                    <span>{{ formatCurrency(order.unitPrice) }}</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 class="text-sm font-medium text-gray-500 mb-3">称重信息</h3>
                <div class="card p-4 space-y-2">
                  <div class="flex justify-between">
                    <span class="text-gray-500">总重量</span>
                    <span class="font-medium">{{ formatWeight(order.totalWeight) }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">计算件数</span>
                    <span>{{ order.calculatedCount }} 件</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">实际件数</span>
                    <span>{{ order.actualCount }} 件</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">偏差</span>
                    <span :class="order.deviation && order.deviation > 0.5 ? 'text-red-600' : ''">
                      {{ order.deviation ? formatWeight(order.deviation) : '-' }}
                    </span>
                  </div>
                  <div class="flex justify-between text-lg font-bold text-primary-700 pt-2 border-t">
                    <span>总金额</span>
                    <span>{{ formatCurrency(order.totalAmount) }}</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 class="text-sm font-medium text-gray-500 mb-3">操作信息</h3>
                <div class="card p-4 space-y-2">
                  <div class="flex justify-between">
                    <span class="text-gray-500">操作员</span>
                    <span>{{ order.operatorName }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">创建时间</span>
                    <span>{{ formatDateTime(order.createdAt) }}</span>
                  </div>
                  <div v-if="order.lockedAt" class="flex justify-between">
                    <span class="text-gray-500">锁定时间</span>
                    <span>{{ formatDateTime(order.lockedAt) }}</span>
                  </div>
                  <div v-if="order.printedAt" class="flex justify-between">
                    <span class="text-gray-500">打印时间</span>
                    <span>{{ formatDateTime(order.printedAt) }}</span>
                  </div>
                  <div v-if="order.completedAt" class="flex justify-between">
                    <span class="text-gray-500">完成时间</span>
                    <span>{{ formatDateTime(order.completedAt) }}</span>
                  </div>
                </div>
              </div>
              
              <div v-if="order.exceptionReason">
                <h3 class="text-sm font-medium text-gray-500 mb-3">异常原因</h3>
                <div class="card p-4 bg-red-50 border-red-200">
                  <p class="text-red-700">{{ order.exceptionReason }}</p>
                </div>
              </div>
            </div>
            
            <div class="sticky bottom-0 bg-white border-t border-gray-200 p-4">
              <div class="flex gap-2">
                <button
                  v-if="canLock(order.status)"
                  @click="emit('lock', order.id)"
                  class="btn-primary flex-1"
                >
                  🔒 锁定订单
                </button>
                
                <button
                  v-if="canPrint(order.status)"
                  @click="emit('print', order.id)"
                  class="btn-primary flex-1"
                >
                  🖨️ 打印标签
                </button>
                
                <button
                  v-if="canComplete(order.status) && authStore.isAdmin"
                  @click="emit('complete', order.id)"
                  class="btn-primary flex-1"
                >
                  ✅ 完成
                </button>
                
                <button
                  v-if="canSetException(order.status) && authStore.isAdmin"
                  @click="emit('exception', order.id)"
                  class="btn-danger"
                >
                  ⚠️ 异常
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
