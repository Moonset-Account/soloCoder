<script setup lang="ts">
import { computed } from 'vue'
import { Link, usePage } from '@inertiajs/vue3'

const page = usePage()
const props = page.props as any

const stats = computed(() => ({
  todayRecords: props.stats?.todayTotal?.[0]?.total || 0,
  abnormalToday: props.stats?.abnormalToday?.[0]?.total || 0,
  openAlerts: props.stats?.openAlerts?.[0]?.total || 0,
  filtersNeedingReplacement: props.stats?.filtersNeedingReplacement || 0,
}))

const getBadgeClass = (status: string) => {
  switch (status) {
    case 'open': return 'badge-danger'
    case 'acknowledged': return 'badge-warning'
    case 'resolved': return 'badge-success'
    default: return 'badge-secondary'
  }
}

const getSeverityClass = (severity: string) => {
  return `severity-${severity}`
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'open': return '未处理'
    case 'acknowledged': return '已确认'
    case 'resolved': return '已解决'
    default: return status
  }
}

const getFilterLifeClass = (percentage: number) => {
  if (percentage >= 90) return 'danger'
  if (percentage >= 70) return 'warning'
  return 'normal'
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
        <Link href="/dashboard" class="nav-item active">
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
        <Link href="/alerts" class="nav-item">
          <span class="nav-icon">⚠️</span>
          <span>告警中心</span>
        </Link>
      </nav>
    </aside>

    <main class="main-content">
      <header class="top-bar">
        <h1 class="page-title">监控概览</h1>
        <div class="user-info">
          <span class="user-role">管理员</span>
          <div class="user-avatar">张</div>
        </div>
      </header>

      <div class="content-area">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">今日记录</span>
              <span class="stat-icon" style="background: #dbeafe;">📝</span>
            </div>
            <div class="stat-value">{{ stats.todayRecords }}</div>
            <div class="stat-change neutral">
              <span>水质监测记录</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">今日异常</span>
              <span class="stat-icon" style="background: #fee2e2;">⚠️</span>
            </div>
            <div class="stat-value">{{ stats.abnormalToday }}</div>
            <div class="stat-change" :class="stats.abnormalToday > 0 ? 'negative' : 'positive'">
              <span>{{ stats.abnormalToday > 0 ? '需要处理' : '一切正常' }}</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">待处理告警</span>
              <span class="stat-icon" style="background: #fef3c7;">🔔</span>
            </div>
            <div class="stat-value">{{ stats.openAlerts }}</div>
            <div class="stat-change" :class="stats.openAlerts > 0 ? 'negative' : 'positive'">
              <span>{{ stats.openAlerts > 0 ? '需要关注' : '无未处理告警' }}</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">需更换滤芯</span>
              <span class="stat-icon" style="background: #dcfce7;">🔧</span>
            </div>
            <div class="stat-value">{{ stats.filtersNeedingReplacement }}</div>
            <div class="stat-change" :class="stats.filtersNeedingReplacement > 0 ? 'negative' : 'positive'">
              <span>{{ stats.filtersNeedingReplacement > 0 ? '建议尽快更换' : '滤芯状态良好' }}</span>
            </div>
          </div>
        </div>

        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 1.5rem;">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">最近水质记录</h2>
              <Link href="/records" class="btn btn-sm btn-secondary">查看全部</Link>
            </div>
            <div class="card-body">
              <div v-if="!props.recentRecords || props.recentRecords.length === 0" class="empty-state">
                <div class="empty-state-icon">📋</div>
                <div class="empty-state-text">暂无水质记录</div>
              </div>
              <div v-else class="flex flex-col gap-4">
                <div v-for="record in props.recentRecords?.slice(0, 5)" :key="record.id" class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div class="font-medium">
                      pH: {{ record.ph }} | 余氯: {{ record.chlorine }} mg/L
                    </div>
                    <div class="text-xs text-secondary mt-1">
                      {{ record.recorded_at }} | 温度: {{ record.temperature }}°C
                    </div>
                  </div>
                  <span v-if="record.is_abnormal" class="badge badge-danger">异常</span>
                  <span v-else class="badge badge-success">正常</span>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">活动告警</h2>
              <Link href="/alerts" class="btn btn-sm btn-secondary">查看全部</Link>
            </div>
            <div class="card-body">
              <div v-if="!props.activeAlerts || props.activeAlerts.length === 0" class="empty-state">
                <div class="empty-state-icon">✅</div>
                <div class="empty-state-text">暂无活动告警</div>
              </div>
              <div v-else class="flex flex-col gap-2">
                <div v-for="alert in props.activeAlerts?.slice(0, 5)" :key="alert.id" 
                     class="alert-item" :class="getSeverityClass(alert.severity)">
                  <div class="alert-content">
                    <div class="alert-title">{{ alert.message }}</div>
                    <div class="alert-meta">
                      {{ alert.created_at }} | 
                      <span class="badge" :class="getBadgeClass(alert.status)">
                        {{ getStatusText(alert.status) }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">滤芯状态</h2>
            <Link href="/filters" class="btn btn-sm btn-secondary">管理滤芯</Link>
          </div>
          <div class="card-body">
            <div v-if="!props.filters || props.filters.length === 0" class="empty-state">
              <div class="empty-state-icon">🔧</div>
              <div class="empty-state-text">暂无滤芯记录</div>
            </div>
            <div v-else class="grid grid-cols-2">
              <div v-for="filter in props.filters" :key="filter.id" class="p-4 border rounded-lg mb-2">
                <div class="flex justify-between items-center mb-2">
                  <span class="font-medium">滤芯 #{{ filter.filter_number }}</span>
                  <span v-if="filter.needs_replacement" class="badge badge-danger">需更换</span>
                  <span v-else class="badge badge-success">正常</span>
                </div>
                <div class="progress-bar mb-2">
                  <div class="progress-fill" 
                       :class="getFilterLifeClass((filter.current_hours / filter.life_hours) * 100)"
                       :style="{ width: `${Math.min((filter.current_hours / filter.life_hours) * 100, 100)}%` }">
                  </div>
                </div>
                <div class="text-xs text-secondary">
                  已使用 {{ filter.current_hours }} / {{ filter.life_hours }} 小时 
                  ({{ Math.round((filter.current_hours / filter.life_hours) * 100) }}%)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
