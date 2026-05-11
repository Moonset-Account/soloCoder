<script setup lang="ts">
import type { SampleDetail } from '~/types'

const props = defineProps<{
  open: boolean
  sample: SampleDetail | null
}>()

const emit = defineEmits<{
  close: []
  addLogistics: [sampleId: number]
  addFeedback: [sampleId: number, shipmentId: number]
  review: [feedbackId: number]
}>()

const activeTab = ref<'info' | 'logistics' | 'history'>('info')
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="drawer-backdrop" @click="emit('close')"></div>
    <div :class="['drawer', { open }]">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-size: 1.5rem;">📦</span>
          <div>
            <h3 style="font-size: 1.125rem; font-weight: 600; margin: 0;">样品详情</h3>
            <p v-if="sample" style="font-size: 0.875rem; color: #6b7280; margin: 0;">
              {{ sample.sample_code }} - {{ sample.sample_name }}
            </p>
          </div>
        </div>
        <button class="btn btn-outline btn-sm" @click="emit('close')">
          ✕ 关闭
        </button>
      </div>

      <div v-if="!sample" class="modal-body">
        <div class="empty-state">
          <div class="empty-state-icon">📭</div>
          <p>加载中...</p>
        </div>
      </div>

      <div v-else style="display: flex; flex-direction: column; height: calc(100vh - 65px);">
        <div style="border-bottom: 1px solid #e5e7eb; display: flex;">
          <button
            :class="['btn btn-outline', activeTab === 'info' ? 'btn-primary' : '']"
            style="border-radius: 0; border-top: none; border-left: none; border-right: none;"
            @click="activeTab = 'info'"
          >
            基本信息
          </button>
          <button
            :class="['btn btn-outline', activeTab === 'logistics' ? 'btn-primary' : '']"
            style="border-radius: 0; border-top: none; border-left: none; border-right: none;"
            @click="activeTab = 'logistics'"
          >
            物流追踪
          </button>
          <button
            :class="['btn btn-outline', activeTab === 'history' ? 'btn-primary' : '']"
            style="border-radius: 0; border-top: none; border-left: none; border-right: none;"
            @click="activeTab = 'history'"
          >
            历史记录
          </button>
        </div>

        <div style="flex: 1; overflow-y: auto; padding: 1.25rem;">
          <div v-if="activeTab === 'info'">
            <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem;">
              <StatusBadge type="sample" :status="sample.status" />
              <StatusBadge type="priority" :status="sample.priority" />
            </div>

            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">样品编号</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ sample.sample_code }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">样品名称</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ sample.sample_name }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">客户名称</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ sample.customer_name }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">目的国家</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">🌍 {{ sample.country }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">产品类别</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ sample.category }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">发件人</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ sample.sender }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">数量</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ sample.quantity }} {{ sample.unit }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">重量</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ formatWeight(sample.weight) }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">申报价值</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ formatCurrency(sample.declared_value) }}</p>
              </div>
              <div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">创建时间</p>
                <p style="font-weight: 500; color: #1f2937; margin: 0;">{{ formatDateTime(sample.created_at) }}</p>
              </div>
            </div>

            <div v-if="sample.description" style="margin-top: 1.5rem;">
              <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem;">描述</p>
              <p style="color: #374151; margin: 0;">{{ sample.description }}</p>
            </div>
          </div>

          <div v-if="activeTab === 'logistics'">
            <div v-if="sample.shipments.length === 0" class="empty-state">
              <div class="empty-state-icon">🚚</div>
              <p>暂无物流信息</p>
              <button
                v-if="sample.status === 'pending'"
                class="btn btn-primary"
                style="margin-top: 1rem;"
                @click="emit('addLogistics', sample.id)"
              >
                安排发货
              </button>
            </div>

            <div v-else>
              <div
                v-for="shipment in sample.shipments"
                :key="shipment.id"
                style="margin-bottom: 1.5rem; border: 1px solid #e5e7eb; border-radius: 0.5rem; overflow: hidden;"
              >
                <div style="padding: 1rem; background-color: #f9fafb; border-bottom: 1px solid #e5e7eb;">
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                      <span>🚚</span>
                      <span style="font-weight: 600;">{{ shipment.courier }}</span>
                      <StatusBadge type="shipment" :status="shipment.status as import('~/types').ShipmentStatus" />
                    </div>
                    <button
                      v-if="shipment.status !== 'delivered' && shipment.status !== 'returned' && shipment.status !== 'lost'"
                      class="btn btn-sm btn-outline"
                      @click="emit('addFeedback', sample.id, shipment.id)"
                    >
                      登记签收
                    </button>
                  </div>
                  <p style="font-size: 0.875rem; color: #6b7280; margin: 0;">
                    运单号: <strong>{{ shipment.tracking_number }}</strong>
                  </p>
                  <div style="display: flex; gap: 1rem; font-size: 0.75rem; color: #6b7280; margin-top: 0.25rem;">
                    <span>发货: {{ formatDate(shipment.shipping_date) }}</span>
                    <span v-if="shipment.expected_delivery_date">预计: {{ formatDate(shipment.expected_delivery_date) }}</span>
                    <span v-if="shipment.actual_delivery_date">签收: {{ formatDate(shipment.actual_delivery_date) }}</span>
                  </div>
                  <div style="font-size: 0.75rem; color: #6b7280; margin-top: 0.5rem;">
                    <p>📍 发件地址: {{ shipment.sender_address }}</p>
                    <p>📮 收件地址: {{ shipment.receiver_address }}</p>
                    <p>📞 收件人: {{ shipment.receiver_contact }}</p>
                  </div>
                </div>
                <div style="padding: 1rem;">
                  <h4 style="font-size: 0.875rem; font-weight: 600; margin-bottom: 1rem;">物流节点</h4>
                  <LogisticsTimeline :nodes="shipment.logistics_nodes" />
                </div>

                <div v-if="shipment.feedbacks.length > 0" style="padding: 1rem; border-top: 1px solid #e5e7eb; background-color: #fefce8;">
                  <h4 style="font-size: 0.875rem; font-weight: 600; margin-bottom: 0.75rem;">签收反馈</h4>
                  <div v-for="feedback in shipment.feedbacks" :key="feedback.id" style="margin-bottom: 0.75rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                      <StatusBadge type="condition" :status="feedback.condition as import('~/types').ConditionType" />
                      <span v-if="feedback.needs_review" class="badge bg-orange-100 text-orange-800">需审核</span>
                      <span v-if="feedback.review_status === 'approved'" class="badge bg-green-100 text-green-800">已通过</span>
                      <span v-if="feedback.review_status === 'rejected'" class="badge bg-red-100 text-red-800">已驳回</span>
                    </div>
                    <p style="font-size: 0.875rem; color: #374151; margin: 0.25rem 0;">
                      <strong>{{ feedback.received_by }}</strong> 于 {{ formatDateTime(feedback.received_at) }} 签收
                    </p>
                    <p v-if="feedback.feedback_note" style="font-size: 0.875rem; color: #6b7280; margin: 0.25rem 0;">
                      备注: {{ feedback.feedback_note }}
                    </p>
                    <button
                      v-if="feedback.needs_review && feedback.review_status === 'pending'"
                      class="btn btn-sm btn-primary"
                      style="margin-top: 0.5rem;"
                      @click="emit('review', feedback.id)"
                    >
                      处理审核
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="activeTab === 'history'">
            <div v-if="sample.history.length === 0" class="empty-state">
              <div class="empty-state-icon">📜</div>
              <p>暂无历史记录</p>
            </div>

            <div v-else class="timeline">
              <div
                v-for="(record, index) in sample.history"
                :key="record.id"
                class="timeline-item"
              >
                <div
                  class="timeline-dot"
                  :style="{ backgroundColor: index === 0 ? '#2563eb' : '#d1d5db' }"
                ></div>
                <div class="timeline-content">
                  <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                    <span style="font-weight: 600; color: #1f2937;">{{ record.action }}</span>
                    <span v-if="index === 0" class="badge bg-blue-100 text-blue-800">最新</span>
                  </div>
                  <div v-if="record.old_status || record.new_status" style="font-size: 0.875rem; color: #6b7280; margin-bottom: 0.25rem;">
                    状态变更: 
                    <span v-if="record.old_status">{{ SAMPLE_STATUS[record.old_status as import('~/types').SampleStatus]?.label || record.old_status }}</span>
                    <span v-if="record.old_status && record.new_status"> → </span>
                    <span v-if="record.new_status">{{ SAMPLE_STATUS[record.new_status as import('~/types').SampleStatus]?.label || record.new_status }}</span>
                  </div>
                  <p v-if="record.details" style="font-size: 0.875rem; color: #374151; margin: 0;">
                    {{ record.details }}
                  </p>
                  <div style="display: flex; align-items: center; gap: 1rem; margin-top: 0.5rem; font-size: 0.75rem; color: #9ca3af;">
                    <span>🕐 {{ formatDateTime(record.operated_at) }}</span>
                    <span>👤 {{ (record as unknown as { operator_name?: string }).operator_name || '系统' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
