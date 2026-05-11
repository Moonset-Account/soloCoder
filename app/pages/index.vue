<script setup lang="ts">
const { isLoggedIn, isAdmin } = useAuth()
const { success, error } = useNotification()

const stats = ref<{
  total: number
  pendingShip: number
  inTransit: number
  overdue: number
  pendingReview: number
  byStatus: Record<string, number>
  byPriority: Record<string, number>
  byCountry: Array<{ country: string; count: number }>
} | null>(null)

const loading = ref(true)

const statCards = computed(() => {
  if (!stats.value) return []
  
  return [
    { title: '总样品数', value: stats.value.total, icon: '📦', color: 'bg-blue-50 text-blue-600' },
    { title: '待发货', value: stats.value.pendingShip, icon: '⏳', color: 'bg-yellow-50 text-yellow-600' },
    { title: '运输中', value: stats.value.inTransit, icon: '🚚', color: 'bg-cyan-50 text-cyan-600' },
    { title: '已超时', value: stats.value.overdue, icon: '⚠️', color: 'bg-red-50 text-red-600' },
    { title: '待审核', value: stats.value.pendingReview, icon: '🔍', color: 'bg-orange-50 text-orange-600' }
  ]
})

const fetchStats = async () => {
  loading.value = true
  try {
    const response = await $fetch('/api/stats')
    if (response.success) {
      stats.value = response.data as typeof stats.value
    }
  } catch (e) {
    error('获取统计数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (isLoggedIn.value) {
    fetchStats()
  }
})

watch(isLoggedIn, (val) => {
  if (val) {
    fetchStats()
  }
})

definePageMeta({
  middleware: 'auth'
})
</script>

<template>
  <div>
    <div v-if="loading" style="display: flex; justify-content: center; padding: 3rem;">
      <ClientOnly>
        <div class="loading-spinner" style="width: 2rem; height: 2rem;"></div>
      </ClientOnly>
    </div>

    <div v-else>
      <div class="card" style="margin-bottom: 1.5rem;">
        <div class="card-body">
          <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem;">
            <span style="font-size: 1.5rem;">👋</span>
            <div>
              <h3 style="font-size: 1.125rem; font-weight: 600; margin: 0;">欢迎回来！</h3>
              <p style="color: #6b7280; margin: 0; font-size: 0.875rem;">
                {{ isAdmin ? '您拥有系统所有权限，可以查看和管理所有样品' : '您可以管理和追踪负责的样品寄送' }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
        <div
          v-for="card in statCards"
          :key="card.title"
          class="stat-card"
        >
          <div :class="['stat-card-icon', card.color]" style="display: inline-block; padding: 0.5rem; border-radius: 0.5rem; margin-bottom: 0.5rem;">
            {{ card.icon }}
          </div>
          <div class="stat-card-title">{{ card.title }}</div>
          <div class="stat-card-value">{{ card.value }}</div>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem;">
        <div class="card">
          <div class="card-header">
            <h3 style="font-weight: 600; margin: 0;">按状态分布</h3>
          </div>
          <div class="card-body">
            <div v-if="stats?.byStatus" style="display: flex; flex-direction: column; gap: 0.75rem;">
              <div
                v-for="(count, status) in stats.byStatus"
                :key="status"
                style="display: flex; align-items: center; gap: 0.75rem;"
              >
                <StatusBadge
                  type="sample"
                  :status="status as import('~/types').SampleStatus"
                  style="min-width: 80px; justify-content: center;"
                />
                <div style="flex: 1;">
                  <div style="height: 8px; background-color: #e5e7eb; border-radius: 4px; overflow: hidden;">
                    <div
                      style="height: 100%; background-color: #2563eb; transition: width 0.5s;"
                      :style="{ width: `${(count / stats.total) * 100}%` }"
                    ></div>
                  </div>
                </div>
                <span style="font-weight: 600; min-width: 40px; text-align: right;">{{ count }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 style="font-weight: 600; margin: 0;">快捷操作</h3>
          </div>
          <div class="card-body">
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
              <NuxtLink
                to="/shipment"
                style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.5rem; background-color: #f0f9ff; border-radius: 0.5rem; text-decoration: none; color: inherit; transition: all 0.2s;"
                style-hover="background-color: #e0f2fe;"
              >
                <span style="font-size: 2rem;">📝</span>
                <span style="font-weight: 500;">登记样品</span>
              </NuxtLink>
              <NuxtLink
                to="/shipment?status=pending"
                style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.5rem; background-color: #fefce8; border-radius: 0.5rem; text-decoration: none; color: inherit; transition: all 0.2s;"
              >
                <span style="font-size: 2rem;">🚚</span>
                <span style="font-weight: 500;">安排发货</span>
              </NuxtLink>
              <NuxtLink
                to="/feedback"
                style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.5rem; background-color: #ecfdf5; border-radius: 0.5rem; text-decoration: none; color: inherit; transition: all 0.2s;"
              >
                <span style="font-size: 2rem;">✅</span>
                <span style="font-weight: 500;">签收反馈</span>
              </NuxtLink>
              <NuxtLink
                to="/history"
                style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.5rem; background-color: #f5f3ff; border-radius: 0.5rem; text-decoration: none; color: inherit; transition: all 0.2s;"
              >
                <span style="font-size: 2rem;">📜</span>
                <span style="font-weight: 500;">历史回溯</span>
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <div v-if="stats?.byCountry?.length > 0" class="card" style="margin-top: 1.5rem;">
        <div class="card-header">
          <h3 style="font-weight: 600; margin: 0;">按国家分布 (Top 10)</h3>
        </div>
        <div class="card-body">
          <div style="display: flex; flex-wrap: wrap; gap: 1rem;">
            <div
              v-for="item in stats.byCountry"
              :key="item.country"
              style="display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background-color: #f9fafb; border-radius: 9999px;"
            >
              <span>🌍</span>
              <span style="font-weight: 500;">{{ item.country }}</span>
              <span class="badge bg-blue-100 text-blue-800">{{ item.country }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
