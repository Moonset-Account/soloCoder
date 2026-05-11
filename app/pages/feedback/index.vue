<script setup lang="ts">
import type { Sample, SampleDetail, SampleStatus } from '~/types'

const { currentUser, isAdmin } = useAuth()
const { success, error } = useNotification()

const samples = ref<Array<Sample & { creator_name: string; shipments: unknown[] }>>([])
const loading = ref(true)
const page = ref(1)
const limit = ref(20)
const total = ref(0)
const totalPages = ref(1)

const filters = ref({
  status: '' as SampleStatus | '',
  priority: '',
  search: '',
  sort: 'updated_at',
  order: 'desc' as 'asc' | 'desc'
})

const drawerOpen = ref(false)
const selectedSample = ref<SampleDetail | null>(null)
const showFeedbackModal = ref(false)
const feedbackSampleId = ref<number | null>(null)
const feedbackShipmentId = ref<number | null>(null)
const showReviewModal = ref(false)
const reviewFeedbackId = ref<number | null>(null)

const fetchSamples = async () => {
  loading.value = true
  try {
    const params = {
      ...filters.value,
      page: page.value,
      limit: limit.value,
      status: filters.value.status || undefined
    }
    const response = await $fetch('/api/samples', { params })
    if (response.success) {
      samples.value = response.data.items
      total.value = response.data.pagination.total
      totalPages.value = response.data.pagination.totalPages
    }
  } catch (e) {
    error('获取样品列表失败')
  } finally {
    loading.value = false
  }
}

const openDrawer = async (sampleId: number) => {
  drawerOpen.value = true
  selectedSample.value = null
  try {
    const response = await $fetch(`/api/samples/${sampleId}`)
    if (response.success) {
      selectedSample.value = response.data as SampleDetail
    }
  } catch (e) {
    error('获取样品详情失败')
  }
}

const openFeedback = (sampleId: number, shipmentId: number) => {
  feedbackSampleId.value = sampleId
  feedbackShipmentId.value = shipmentId
  showFeedbackModal.value = true
}

const openReview = (feedbackId: number) => {
  reviewFeedbackId.value = feedbackId
  showReviewModal.value = true
}

watch(filters, () => {
  page.value = 1
  fetchSamples()
}, { deep: true })

onMounted(() => {
  fetchSamples()
})

definePageMeta({
  middleware: 'auth'
})
</script>

<template>
  <div>
    <div class="card" style="margin-bottom: 1.5rem;">
      <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h3 style="font-weight: 600; margin: 0;">签收反馈</h3>
          <p style="font-size: 0.875rem; color: #6b7280; margin: 0.25rem 0 0 0;">
            处理样品签收、异常反馈和审核
          </p>
        </div>
      </div>

      <div class="card-body">
        <div class="filters">
          <div class="filter-item">
            <label class="filter-label">搜索</label>
            <input
              v-model="filters.search"
              type="text"
              class="filter-input"
              placeholder="编号/名称/客户..."
            />
          </div>
          <div class="filter-item">
            <label class="filter-label">状态</label>
            <select v-model="filters.status" class="filter-select">
              <option value="">全部状态</option>
              <option value="shipped">已发货</option>
              <option value="in_transit">运输中</option>
              <option value="delivered">已送达</option>
              <option value="review">待审核</option>
            </select>
          </div>
          <div class="filter-item">
            <label class="filter-label">排序</label>
            <select v-model="filters.sort" class="filter-select">
              <option value="updated_at">更新时间</option>
              <option value="created_at">创建时间</option>
            </select>
          </div>
          <div class="filter-item" style="align-self: flex-end;">
            <button class="btn btn-outline btn-sm" @click="() => {
              filters = {
                status: '',
                priority: '',
                search: '',
                sort: 'updated_at',
                order: 'desc'
              }
            }">
              🔄 重置
            </button>
          </div>
        </div>

        <div v-if="loading" class="empty-state">
          <ClientOnly>
            <div class="loading-spinner" style="width: 2rem; height: 2rem; margin-bottom: 1rem;"></div>
          </ClientOnly>
          <p>加载中...</p>
        </div>

        <div v-else-if="samples.length === 0" class="empty-state">
          <div class="empty-state-icon">📭</div>
          <p>暂无待处理的样品</p>
        </div>

        <div v-else style="overflow-x: auto;">
          <table class="table">
            <thead>
              <tr>
                <th>样品编号</th>
                <th>样品名称</th>
                <th>客户</th>
                <th>国家</th>
                <th>状态</th>
                <th>优先级</th>
                <th>更新时间</th>
                <th style="width: 200px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="sample in samples" :key="sample.id">
                <td>
                  <strong>{{ sample.sample_code }}</strong>
                </td>
                <td>{{ sample.sample_name }}</td>
                <td>{{ sample.customer_name }}</td>
                <td>🌍 {{ sample.country }}</td>
                <td>
                  <StatusBadge type="sample" :status="sample.status" />
                </td>
                <td>
                  <StatusBadge type="priority" :status="sample.priority" />
                </td>
                <td>{{ formatDateTime(sample.updated_at) }}</td>
                <td>
                  <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button class="btn btn-outline btn-sm" @click="openDrawer(sample.id)">
                      详情
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <div v-if="totalPages > 1" class="pagination">
            <button
              class="pagination-btn"
              :disabled="page === 1"
              @click="page--"
            >
              ←
            </button>
            <button
              v-for="p in Math.min(totalPages, 5)"
              :key="p"
              :class="['pagination-btn', { active: p === page }]"
              @click="page = p"
            >
              {{ p }}
            </button>
            <button
              class="pagination-btn"
              :disabled="page === totalPages"
              @click="page++"
            >
              →
            </button>
            <span style="color: #6b7280; font-size: 0.875rem; margin-left: 1rem;">
              共 {{ total }} 条
            </span>
          </div>
        </div>
      </div>
    </div>

    <SampleDetailDrawer
      :open="drawerOpen"
      :sample="selectedSample"
      @close="drawerOpen = false"
      @add-feedback="(sampleId, shipmentId) => openFeedback(sampleId, shipmentId)"
      @review="(feedbackId) => openReview(feedbackId)"
    />

    <CreateFeedbackModal
      v-if="showFeedbackModal"
      :open="showFeedbackModal"
      :sample-id="feedbackSampleId"
      :shipment-id="feedbackShipmentId"
      @close="showFeedbackModal = false"
      @success="() => {
        success('签收反馈已提交')
        showFeedbackModal = false
        drawerOpen = false
        fetchSamples()
      }"
    />

    <ReviewModal
      v-if="showReviewModal"
      :open="showReviewModal"
      :feedback-id="reviewFeedbackId"
      @close="showReviewModal = false"
      @success="() => {
        success('审核处理完成')
        showReviewModal = false
        drawerOpen = false
        fetchSamples()
      }"
    />
  </div>
</template>
