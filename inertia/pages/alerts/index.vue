<script setup lang="ts">
import { ref, computed } from 'vue'
import { Link, usePage, router, useForm } from '@inertiajs/vue3'

const page = usePage()
const props = page.props as any

const alerts = computed(() => props.alerts?.data || [])
const currentStatus = computed(() => props.currentStatus || 'open')

const stats = computed(() => ({
  total: props.stats?.total?.[0]?.total || 0,
  open: props.stats?.open?.[0]?.total || 0,
  acknowledged: props.stats?.acknowledged?.[0]?.total || 0,
  resolved: props.stats?.resolved?.[0]?.total || 0,
}))

const statusOptions = [
  { value: 'all', label: '全部', count: computed(() => stats.value.total) },
  { value: 'open', label: '未处理', count: computed(() => stats.value.open) },
  { value: 'acknowledged', label: '已确认', count: computed(() => stats.value.acknowledged) },
  { value: 'resolved', label: '已解决', count: computed(() => stats.value.resolved) },
]

const showResolveModal = ref(false)
const selectedAlertId = ref<number | null>(null)
const resolveForm = useForm({
  resolutionNotes: '',
})

const getSeverityClass = (severity: string) => {
  return `severity-${severity}`
}

const getSeverityText = (severity: string) => {
  switch (severity) {
    case 'low': return '低'
    case 'medium': return '中'
    case 'high': return '高'
    case 'critical': return '紧急'
    default: return severity
  }
}

const getSeverityBadgeClass = (severity: string) => {
  switch (severity) {
    case 'low': return 'badge-info'
    case 'medium': return 'badge-warning'
    case 'high': return 'badge-danger'
    case 'critical': return 'badge-danger'
    default: return 'badge-secondary'
  }
}

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'open': return 'badge-danger'
    case 'acknowledged': return 'badge-warning'
    case 'resolved': return 'badge-success'
    default: return 'badge-secondary'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'open': return '未处理'
    case 'acknowledged': return '已确认'
    case 'resolved': return '已解决'
    default: return status
  }
}

const getTypeText = (type: string) => {
  switch (type) {
    case 'water_quality': return '水质异常'
    case 'filter': return '滤芯更换'
    default: return type
  }
}

const getTypeBadgeClass = (type: string) => {
  switch (type) {
    case 'water_quality': return 'badge-info'
    case 'filter': return 'badge-warning'
    default: return 'badge-secondary'
  }
}

const changeStatusFilter = (status: string) => {
  router.visit(`/alerts?status=${status}`, { preserveState: true })
}

const acknowledgeAlert = (alertId: number) => {
  router.post(`/alerts/${alertId}/acknowledge`, {}, { preserveState: true })
}

const openResolveModal = (alertId: number) => {
  selectedAlertId.value = alertId
  showResolveModal.value = true
}

const closeResolveModal = () => {
  showResolveModal.value = false
  selectedAlertId.value = null
  resolveForm.reset()
}

const submitResolve = () => {
  if (!selectedAlertId.value) return
  
  router.post(`/alerts/${selectedAlertId.value}/resolve`, resolveForm.data, {
    preserveState: true,
    onSuccess: () => {
      closeResolveModal()
    }
  })
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-title">🏊 游泳馆监测</div>
        <div class="sidebar-subtitle">水质与滤芯管理系统</div>
      </div>
      <nav class="sidebar-nav">
        <Link href="/dashboard" class="nav-item">
          <span class="nav-icon">📊</span>
          <span>监控概览</span>
        </Link>
        <Link href="/records" class="nav-item">
          <span class="nav-icon">📋</span>
          <span>水质记录</span>
        </Link>
        <Link href="/filters" class="nav-item">
          <span class="nav-icon">🔧</span>
          <span>滤芯管理</span>
        </Link>
        <Link href="/analytics" class="nav-item">
          <span class="nav-icon">📈</span>
          <span>趋势分析</span>
        </Link>
        <Link href="/alerts" class="nav-item active">
          <span class="nav-icon">⚠️</span>
          <span>告警中心</span>
        </Link>
      </nav>
    </aside>

    <main class="main-content">
      <header class="top-bar">
        <h1 class="page-title">告警中心</h1>
      </header>

      <div class="content-area">
        <!-- 统计卡片 -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">告警总数</span>
              <span class="stat-icon" style="background: #dbeafe;">📋</span>
            </div>
            <div class="stat-value">{{ stats.total }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">待处理</span>
              <span class="stat-icon" style="background: #fee2e2;">🔴</span>
            </div>
            <div class="stat-value">{{ stats.open }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">处理中</span>
              <span class="stat-icon" style="background: #fef3c7;">🟡</span>
            </div>
            <div class="stat-value">{{ stats.acknowledged }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">已解决</span>
              <span class="stat-icon" style="background: #dcfce7;">✅</span>
            </div>
            <div class="stat-value">{{ stats.resolved }}</div>
          </div>
        </div>

        <!-- 状态筛选 -->
        <div class="card">
          <div class="card-body">
            <div class="filter-bar">
              <div 
                v-for="option in statusOptions" 
                :key="option.value"
                @click="changeStatusFilter(option.value)"
                class="filter-badge"
                :class="{ active: currentStatus === option.value }">
                <span>{{ option.label }}</span>
                <span class="badge" :class="option.value === 'open' ? 'badge-danger' : (option.value === 'acknowledged' ? 'badge-warning' : (option.value === 'resolved' ? 'badge-success' : 'badge-secondary'))">
                  {{ option.count.value }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 告警列表 -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">告警列表</h2>
          </div>
          <div class="card-body">
            <div v-if="alerts.length === 0" class="empty-state">
              <div class="empty-state-icon">✅</div>
              <div class="empty-state-text">暂无告警记录</div>
            </div>
            <div v-else class="flex flex-col gap-4">
              <div 
                v-for="alert in alerts" 
                :key="alert.id" 
                class="alert-item" 
                :class="getSeverityClass(alert.severity)">
                <div class="alert-content">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="badge" :class="getSeverityBadgeClass(alert.severity)">
                      严重性: {{ getSeverityText(alert.severity) }}
                    </span>
                    <span class="badge" :class="getTypeBadgeClass(alert.type)">
                      {{ getTypeText(alert.type) }}
                    </span>
                    <span class="badge" :class="getStatusBadgeClass(alert.status)">
                      {{ getStatusText(alert.status) }}
                    </span>
                  </div>
                  <div class="alert-title">{{ alert.message }}</div>
                  <div class="alert-meta">
                    创建时间: {{ alert.created_at }}
                    <span v-if="alert.resolution_notes" class="ml-2">
                      | 处理备注: {{ alert.resolution_notes }}
                    </span>
                  </div>
                </div>
                <div class="alert-actions">
                  <button 
                    v-if="alert.status === 'open'"
                    @click="acknowledgeAlert(alert.id)"
                    class="btn btn-sm btn-secondary">
                    确认
                  </button>
                  <button 
                    v-if="alert.status !== 'resolved'"
                    @click="openResolveModal(alert.id)"
                    class="btn btn-sm btn-success">
                    解决
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 解决告警模态框 -->
    <div v-if="showResolveModal" class="modal-overlay" @click.self="closeResolveModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="font-semibold">标记为已解决</h3>
          <button @click="closeResolveModal" class="text-2xl">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">处理备注</label>
            <textarea 
              v-model="resolveForm.resolutionNotes" 
              class="form-input form-textarea"
              placeholder="请输入处理结果..."
            ></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="closeResolveModal" class="btn btn-secondary">取消</button>
          <button @click="submitResolve" class="btn btn-primary" :disabled="resolveForm.processing">
            {{ resolveForm.processing ? '保存中...' : '确认解决' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
