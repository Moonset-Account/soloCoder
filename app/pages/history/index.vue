<script setup lang="ts">
import type { Sample, SampleDetail } from '~/types'

const { error } = useNotification()

const samples = ref<Array<Sample & { creator_name: string; shipments: unknown[] }>>([])
const loading = ref(true)
const page = ref(1)
const limit = ref(20)
const total = ref(0)
const totalPages = ref(1)

const filters = ref({
  status: '' as string,
  search: '',
  dateFrom: '',
  dateTo: '',
  sort: 'created_at',
  order: 'desc' as 'asc' | 'desc'
})

const drawerOpen = ref(false)
const selectedSample = ref<SampleDetail | null>(null)

const fetchSamples = async () => {
  loading.value = true
  try {
    const params = {
      ...filters.value,
      page: page.value,
      limit: limit.value,
      status: filters.value.status || undefined,
      dateFrom: filters.value.dateFrom || undefined,
      dateTo: filters.value.dateTo || undefined
    }
    const response = await $fetch('/api/samples', { params })
    if (response.success) {
      samples.value = response.data.items
      total.value = response.data.pagination.total
      totalPages.value = response.data.pagination.totalPages
    }
  } catch (e) {
    error('获取历史数据失败')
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
          <h3 style="font-weight: 600; margin: 0;">历史回溯</h3>
          <p style="font-size: 0.875rem; color: #6b7280; margin: 0.25rem 0 0 0;">
            查看所有样品的完整历史记录和流转轨迹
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
              <option v-for="(info, key) in SAMPLE_STATUS" :key="key" :value="key">
                {{ info.label }}
              </option>
            </select>
          </div>
          <div class="filter-item">
            <label class="filter-label">开始日期</label>
            <input
              v-model="filters.dateFrom"
              type="date"
              class="filter-input"
            />
          </div>
          <div class="filter-item">
            <label class="filter-label">结束日期</label>
            <input
              v-model="filters.dateTo"
              type="date"
              class="filter-input"
            />
          </div>
          <div class="filter-item" style="align-self: flex-end;">
            <button class="btn btn-outline btn-sm" @click="() => {
              filters = {
                status: '',
                search: '',
                dateFrom: '',
                dateTo: '',
                sort: 'created_at',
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
          <div class="empty-state-icon">📜</div>
          <p>暂无历史记录</p>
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
                <th>创建人</th>
                <th>创建时间</th>
                <th>更新时间</th>
                <th style="width: 100px;">操作</th>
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
                <td>{{ (sample as unknown as { creator_name?: string }).creator_name || '-' }}</td>
                <td>{{ formatDate(sample.created_at) }}</td>
                <td>{{ formatDate(sample.updated_at) }}</td>
                <td>
                  <button class="btn btn-outline btn-sm" @click="openDrawer(sample.id)">
                    查看
                  </button>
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
    />
  </div>
</template>
