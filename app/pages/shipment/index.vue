<script setup lang="ts">
import type { Sample, SampleDetail, SampleFilterParams, SampleStatus, Priority } from '~/types'

const { currentUser, isAdmin } = useAuth()
const { success, error, info } = useNotification()
const route = useRoute()

const samples = ref<Array<Sample & { creator_name: string; shipments: unknown[] }>>([])
const loading = ref(true)
const page = ref(1)
const limit = ref(20)
const total = ref(0)
const totalPages = ref(1)

const filters = ref<SampleFilterParams & { sort?: string; order?: 'asc' | 'desc' }>({
  status: (route.query.status as SampleStatus) || undefined,
  priority: undefined,
  search: '',
  sort: 'created_at',
  order: 'desc'
})

const showCreateModal = ref(false)
const showShipmentModal = ref(false)
const selectedSampleId = ref<number | null>(null)
const drawerOpen = ref(false)
const selectedSample = ref<SampleDetail | null>(null)

const selectedIds = ref<number[]>([])
const showBatchActions = computed(() => selectedIds.value.length > 0)

const batchActionLoading = ref(false)

const canBatchShip = computed(() => {
  return selectedIds.value.every(id => {
    const sample = samples.value.find(s => s.id === id)
    return sample && sample.status === 'pending'
  })
})

const fetchSamples = async () => {
  loading.value = true
  try {
    const params = {
      ...filters.value,
      page: page.value,
      limit: limit.value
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

const toggleSelectAll = () => {
  if (selectedIds.value.length === samples.value.length) {
    selectedIds.value = []
  } else {
    selectedIds.value = samples.value.map(s => s.id)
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

const handleShipment = (sampleId: number) => {
  selectedSampleId.value = sampleId
  showShipmentModal.value = true
}

const handleBatchShip = async () => {
  if (!canBatchShip.value) {
    error('只能批量处理"待发货"状态的样品')
    return
  }

  batchActionLoading.value = true
  try {
    const response = await $fetch('/api/samples/batch', {
      method: 'POST',
      body: {
        sample_ids: selectedIds.value,
        action: 'batch_ship',
        operated_by: currentUser.value?.id
      }
    })
    if (response.success) {
      success(response.message || '批量操作成功')
      selectedIds.value = []
      fetchSamples()
    } else {
      error(response.error || '批量操作失败')
    }
  } catch (e) {
    error('批量操作失败')
  } finally {
    batchActionLoading.value = false
  }
}

watch(
  () => route.query.status,
  (val) => {
    if (val) {
      filters.value.status = val as SampleStatus
      fetchSamples()
    }
  }
)

watch(filters, () => {
  page.value = 1
  fetchSamples()
}, { deep: true })

definePageMeta({
  middleware: 'auth'
})
</script>

<template>
  <div>
    <div class="card" style="margin-bottom: 1.5rem;">
      <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h3 style="font-weight: 600; margin: 0;">样品管理</h3>
          <p style="font-size: 0.875rem; color: #6b7280; margin: 0.25rem 0 0 0;">
            登记样品、安排发货、追踪物流
          </p>
        </div>
        <button class="btn btn-primary" @click="showCreateModal = true">
          ➕ 新增样品
        </button>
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
              <option v-for="(info, key) in SAMPLE_STATUS" :key="key" :value="key">
                {{ info.label }}
              </option>
            </select>
          </div>
          <div class="filter-item">
            <label class="filter-label">优先级</label>
            <select v-model="filters.priority" class="filter-select">
              <option value="">全部优先级</option>
              <option v-for="(info, key) in PRIORITY" :key="key" :value="key">
                {{ info.label }}
              </option>
            </select>
          </div>
          <div class="filter-item">
            <label class="filter-label">排序</label>
            <select v-model="filters.sort" class="filter-select">
              <option value="created_at">创建时间</option>
              <option value="updated_at">更新时间</option>
              <option value="sample_code">样品编号</option>
            </select>
          </div>
          <div class="filter-item">
            <label class="filter-label">顺序</label>
            <select v-model="filters.order" class="filter-select">
              <option value="desc">降序</option>
              <option value="asc">升序</option>
            </select>
          </div>
          <div class="filter-item" style="align-self: flex-end;">
            <button class="btn btn-outline btn-sm" @click="() => {
              filters.value = { search: '', sort: 'created_at', order: 'desc' }
              selectedIds.value = []
            }">
              🔄 重置
            </button>
          </div>
        </div>

        <div v-if="showBatchActions" class="batch-actions">
          <span>
            <strong>{{ selectedIds.length }}</strong> 项已选中
          </span>
          <button
            class="btn btn-success btn-sm"
            :disabled="!canBatchShip || batchActionLoading"
            @click="handleBatchShip"
          >
            <ClientOnly>
              <span v-if="batchActionLoading" class="loading-spinner" style="margin-right: 0.25rem; width: 0.875rem; height: 0.875rem;"></span>
            </ClientOnly>
            批量标记发货
          </button>
          <button class="btn btn-outline btn-sm" @click="selectedIds = []">
            取消选择
          </button>
        </div>

        <div v-if="loading" class="empty-state">
          <ClientOnly>
            <div class="loading-spinner" style="width: 2rem; height: 2rem; margin-bottom: 1rem;"></div>
          </ClientOnly>
          <p>加载中...</p>
        </div>

        <div v-else-if="samples.length === 0" class="empty-state">
          <div class="empty-state-icon">📦</div>
          <p>暂无样品数据</p>
          <button class="btn btn-primary" style="margin-top: 1rem;" @click="showCreateModal = true">
            创建第一个样品
          </button>
        </div>

        <div v-else style="overflow-x: auto;">
          <table class="table">
            <thead>
              <tr>
                <th style="width: 40px;">
                  <div class="checkbox-group">
                    <input
                      type="checkbox"
                      :checked="selectedIds.length === samples.length && samples.length > 0"
                      @change="toggleSelectAll"
                    />
                  </div>
                </th>
                <th>样品编号</th>
                <th>样品名称</th>
                <th>客户</th>
                <th>国家</th>
                <th>类别</th>
                <th>状态</th>
                <th>优先级</th>
                <th>创建人</th>
                <th>创建时间</th>
                <th style="width: 200px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="sample in samples" :key="sample.id">
                <td>
                  <div class="checkbox-group">
                    <input
                      type="checkbox"
                      :checked="selectedIds.includes(sample.id)"
                      @change="toggleSelect(sample.id)"
                    />
                  </div>
                </td>
                <td>
                  <strong>{{ sample.sample_code }}</strong>
                </td>
                <td>{{ sample.sample_name }}</td>
                <td>{{ sample.customer_name }}</td>
                <td>🌍 {{ sample.country }}</td>
                <td>{{ sample.category }}</td>
                <td>
                  <StatusBadge type="sample" :status="sample.status" />
                </td>
                <td>
                  <StatusBadge type="priority" :status="sample.priority" />
                </td>
                <td>{{ sample.creator_name }}</td>
                <td>{{ formatDate(sample.created_at) }}</td>
                <td>
                  <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button class="btn btn-outline btn-sm" @click="openDrawer(sample.id)">
                      详情
                    </button>
                    <button
                      v-if="sample.status === 'pending'"
                      class="btn btn-primary btn-sm"
                      @click="handleShipment(sample.id)"
                    >
                      安排发货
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
      @add-logistics="(id) => {
        selectedSampleId = id
        showShipmentModal = true
      }"
    />

    <CreateSampleModal
      v-if="showCreateModal"
      :open="showCreateModal"
      @close="showCreateModal = false"
      @success="() => {
        success('样品创建成功')
        showCreateModal = false
        fetchSamples()
      }"
    />

    <CreateShipmentModal
      v-if="showShipmentModal"
      :open="showShipmentModal"
      :sample-id="selectedSampleId"
      @close="showShipmentModal = false"
      @success="() => {
        success('发货信息创建成功')
        showShipmentModal = false
        fetchSamples()
      }"
    />
  </div>
</template>
