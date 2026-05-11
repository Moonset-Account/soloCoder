<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Link, usePage, router } from '@inertiajs/vue3'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const page = usePage()
const props = page.props as any

const timeRange = ref(props.timeRange || 'week')

const timeRangeOptions = [
  { value: 'day', label: '近1天' },
  { value: 'week', label: '近1周' },
  { value: 'month', label: '近1月' },
  { value: 'quarter', label: '近3月' },
]

const changeTimeRange = (range: string) => {
  timeRange.value = range
  router.visit(`/analytics?timeRange=${range}`, { preserveState: true })
}

const timeSeriesData = computed(() => props.timeSeriesData || [])
const filterData = computed(() => props.filterData || [])
const summary = computed(() => props.summary || {})
const trends = computed(() => props.trends || {})

const phChartData = computed(() => ({
  labels: timeSeriesData.value.map(d => d.time),
  datasets: [
    {
      label: 'pH值',
      data: timeSeriesData.value.map(d => d.ph),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true,
      tension: 0.4,
    }
  ]
}))

const chlorineChartData = computed(() => ({
  labels: timeSeriesData.value.map(d => d.time),
  datasets: [
    {
      label: '余氯 (mg/L)',
      data: timeSeriesData.value.map(d => d.chlorine),
      borderColor: '#22c55e',
      backgroundColor: 'rgba(34, 197, 94, 0.1)',
      fill: true,
      tension: 0.4,
    }
  ]
}))

const temperatureChartData = computed(() => ({
  labels: timeSeriesData.value.map(d => d.time),
  datasets: [
    {
      label: '温度 (°C)',
      data: timeSeriesData.value.map(d => d.temperature),
      borderColor: '#f59e0b',
      backgroundColor: 'rgba(245, 158, 11, 0.1)',
      fill: true,
      tension: 0.4,
    }
  ]
}))

const filterChartData = computed(() => {
  const uniqueFilters = [...new Set(filterData.value.map(d => d.filterNumber))]
  const colors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6']
  
  return {
    labels: filterData.value.map(d => d.time),
    datasets: uniqueFilters.map((filterNum, index) => ({
      label: `滤芯 #${filterNum} 寿命`,
      data: filterData.value
        .filter(d => d.filterNumber === filterNum)
        .map(d => d.lifePercentage),
      borderColor: colors[index % colors.length],
      backgroundColor: 'transparent',
      borderWidth: 2,
      tension: 0.4,
      pointRadius: 4,
    }))
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'top' as const,
    },
    tooltip: {
      mode: 'index' as const,
      intersect: false,
    }
  },
  interaction: {
    mode: 'nearest' as const,
    axis: 'x' as const,
    intersect: false,
  },
  scales: {
    x: {
      grid: {
        display: false,
      }
    },
    y: {
      beginAtZero: false,
    }
  }
}

const getTrendIcon = (trend: string) => {
  switch (trend) {
    case 'up': return '⬆️'
    case 'down': return '⬇️'
    default: return '➡️'
  }
}

const getTrendText = (trend: string) => {
  switch (trend) {
    case 'up': return '上升趋势'
    case 'down': return '下降趋势'
    default: return '保持稳定'
  }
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
        <Link href="/analytics" class="nav-item active">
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
        <h1 class="page-title">趋势分析</h1>
        <div class="time-range-selector">
          <button 
            v-for="option in timeRangeOptions" 
            :key="option.value"
            @click="changeTimeRange(option.value)"
            class="time-range-btn"
            :class="{ active: timeRange === option.value }">
            {{ option.label }}
          </button>
        </div>
      </header>

      <div class="content-area">
        <!-- 摘要卡片 -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">记录总数</span>
              <span class="stat-icon" style="background: #dbeafe;">📊</span>
            </div>
            <div class="stat-value">{{ summary.totalRecords }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">异常记录</span>
              <span class="stat-icon" style="background: #fee2e2;">⚠️</span>
            </div>
            <div class="stat-value">{{ summary.abnormalCount }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">平均pH值</span>
              <span class="stat-icon" style="background: #dbeafe;">⚗️</span>
            </div>
            <div class="stat-value">{{ summary.avgPh }}</div>
            <div class="stat-change neutral">
              {{ getTrendIcon(trends.ph) }} {{ getTrendText(trends.ph) }}
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">平均余氯</span>
              <span class="stat-icon" style="background: #dcfce7;">🧪</span>
            </div>
            <div class="stat-value">{{ summary.avgChlorine }} mg/L</div>
            <div class="stat-change neutral">
              {{ getTrendIcon(trends.chlorine) }} {{ getTrendText(trends.chlorine) }}
            </div>
          </div>
        </div>

        <!-- 水质趋势图 -->
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(500px, 1fr)); gap: 1.5rem;">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">pH值趋势</h2>
            </div>
            <div class="card-body">
              <div v-if="timeSeriesData.length === 0" class="empty-state">
                <div class="empty-state-icon">📈</div>
                <div class="empty-state-text">暂无数据</div>
              </div>
              <div v-else class="chart-container">
                <Line :data="phChartData" :options="chartOptions" />
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">余氯趋势</h2>
            </div>
            <div class="card-body">
              <div v-if="timeSeriesData.length === 0" class="empty-state">
                <div class="empty-state-icon">📈</div>
                <div class="empty-state-text">暂无数据</div>
              </div>
              <div v-else class="chart-container">
                <Line :data="chlorineChartData" :options="chartOptions" />
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">水温趋势</h2>
            </div>
            <div class="card-body">
              <div v-if="timeSeriesData.length === 0" class="empty-state">
                <div class="empty-state-icon">📈</div>
                <div class="empty-state-text">暂无数据</div>
              </div>
              <div v-else class="chart-container">
                <Line :data="temperatureChartData" :options="chartOptions" />
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">滤芯寿命趋势</h2>
            </div>
            <div class="card-body">
              <div v-if="filterData.length === 0" class="empty-state">
                <div class="empty-state-icon">📈</div>
                <div class="empty-state-text">暂无数据</div>
              </div>
              <div v-else class="chart-container">
                <Line :data="filterChartData" :options="chartOptions" />
              </div>
            </div>
          </div>
        </div>

        <!-- 详细统计 -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">统计摘要</h2>
          </div>
          <div class="card-body">
            <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem;">
              <div class="stat-card" style="margin-bottom: 0;">
                <div class="stat-title mb-2">平均温度</div>
                <div class="stat-value">{{ summary.avgTemperature }}°C</div>
                <div class="text-sm text-secondary">
                  {{ getTrendIcon(trends.temperature) }} {{ getTrendText(trends.temperature) }}
                </div>
              </div>
              <div class="stat-card" style="margin-bottom: 0;">
                <div class="stat-title mb-2">平均浊度</div>
                <div class="stat-value">{{ summary.avgTurbidity }}</div>
                <div class="text-sm text-secondary">
                  {{ getTrendIcon(trends.turbidity) }} {{ getTrendText(trends.turbidity) }}
                </div>
              </div>
              <div class="stat-card" style="margin-bottom: 0;">
                <div class="stat-title mb-2">异常率</div>
                <div class="stat-value">
                  {{ summary.totalRecords > 0 ? Math.round((summary.abnormalCount / summary.totalRecords) * 100) : 0 }}%
                </div>
                <div class="text-sm text-secondary">
                  {{ summary.abnormalCount }} / {{ summary.totalRecords }} 条记录
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
