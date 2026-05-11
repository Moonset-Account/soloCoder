<script setup lang="ts">
import { ref, computed } from 'vue'
import { Link, usePage, useForm } from '@inertiajs/vue3'

const page = usePage()
const props = page.props as any

const filters = computed(() => props.filters || [])
const stats = computed(() => props.stats || {})

const showCreateModal = ref(false)

const form = useForm({
  filterNumber: 1,
  lifeHours: 2000,
  currentHours: 0,
  notes: '',
})

const getLifeClass = (current: number, total: number) => {
  const percentage = (current / total) * 100
  if (percentage >= 90) return 'danger'
  if (percentage >= 70) return 'warning'
  return 'normal'
}

const getLifePercentage = (current: number, total: number) => {
  return Math.min((current / total) * 100, 100)
}

const getLifeStatus = (current: number, total: number) => {
  const percentage = (current / total) * 100
  if (percentage >= 90) return { class: 'badge-danger', text: '需更换' }
  if (percentage >= 70) return { class: 'badge-warning', text: '即将到期' }
  return { class: 'badge-success', text: '正常' }
}

const submitForm = () => {
  form.post('/filters', {
    preserveScroll: true,
    onSuccess: () => {
      showCreateModal.value = false
      form.reset()
    }
  })
}

const openCreateModal = () => {
  showCreateModal.value = true
}

const closeCreateModal = () => {
  showCreateModal.value = false
  form.reset()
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
        <Link href="/filters" class="nav-item active">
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
        <h1 class="page-title">滤芯管理</h1>
        <button @click="openCreateModal" class="btn btn-primary">
          + 新增滤芯
        </button>
      </header>

      <div class="content-area">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">滤芯总数</span>
              <span class="stat-icon" style="background: #dbeafe;">🔧</span>
            </div>
            <div class="stat-value">{{ stats.totalFilters || 0 }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">需更换滤芯</span>
              <span class="stat-icon" style="background: #fee2e2;">⚠️</span>
            </div>
            <div class="stat-value">{{ stats.needsReplacement || 0 }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">平均寿命百分比</span>
              <span class="stat-icon" style="background: #dcfce7;">📊</span>
            </div>
            <div class="stat-value">{{ stats.avgLifePercentage || 0 }}%</div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">滤芯状态</h2>
          </div>
          <div class="card-body">
            <div v-if="filters.length === 0" class="empty-state">
              <div class="empty-state-icon">🔧</div>
              <div class="empty-state-text">暂无滤芯记录</div>
              <button @click="openCreateModal" class="btn btn-primary mt-4">
                添加第一个滤芯
              </button>
            </div>
            <div v-else class="grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem;">
              <div v-for="filter in filters" :key="filter.id" class="card" style="margin-bottom: 0;">
                <div class="card-header">
                  <h3 class="card-title">滤芯 #{{ filter.filter_number }}</h3>
                  <span class="badge" :class="getLifeStatus(filter.current_hours, filter.life_hours).class">
                    {{ getLifeStatus(filter.current_hours, filter.life_hours).text }}
                  </span>
                </div>
                <div class="card-body">
                  <div class="mb-4">
                    <div class="flex justify-between text-sm mb-2">
                      <span class="text-secondary">使用寿命</span>
                      <span class="font-medium">
                        {{ filter.current_hours }} / {{ filter.life_hours }} 小时
                      </span>
                    </div>
                    <div class="progress-bar">
                      <div 
                        class="progress-fill" 
                        :class="getLifeClass(filter.current_hours, filter.life_hours)"
                        :style="{ width: `${getLifePercentage(filter.current_hours, filter.life_hours)}%` }">
                      </div>
                    </div>
                    <div class="text-right text-sm mt-1">
                      {{ Math.round(getLifePercentage(filter.current_hours, filter.life_hours)) }}%
                    </div>
                  </div>

                  <div class="grid grid-cols-2 gap-4">
                    <div>
                      <div class="text-xs text-secondary">上次更换时间</div>
                      <div class="text-sm font-medium">{{ filter.last_replaced_at }}</div>
                    </div>
                    <div>
                      <div class="text-xs text-secondary">剩余寿命</div>
                      <div class="text-sm font-medium">
                        {{ filter.life_hours - filter.current_hours }} 小时
                      </div>
                    </div>
                  </div>

                  <div v-if="filter.notes" class="mt-4">
                    <div class="text-xs text-secondary">备注</div>
                    <div class="text-sm">{{ filter.notes }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 创建滤芯模态框 -->
    <div v-if="showCreateModal" class="modal-overlay" @click.self="closeCreateModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="font-semibold">新增滤芯</h3>
          <button @click="closeCreateModal" class="text-2xl">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">滤芯编号</label>
            <input 
              type="number" 
              v-model.number="form.filterNumber" 
              class="form-input"
              placeholder="例如: 1"
              min="1"
            >
          </div>

          <div class="form-group">
            <label class="form-label">设计寿命 (小时)</label>
            <input 
              type="number" 
              v-model.number="form.lifeHours" 
              class="form-input"
              placeholder="例如: 2000"
              min="1"
            >
          </div>

          <div class="form-group">
            <label class="form-label">已使用小时数</label>
            <input 
              type="number" 
              v-model.number="form.currentHours" 
              class="form-input"
              placeholder="例如: 0"
              min="0"
            >
          </div>

          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea 
              v-model="form.notes" 
              class="form-input form-textarea"
              placeholder="添加备注信息..."
            ></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="closeCreateModal" class="btn btn-secondary">取消</button>
          <button @click="submitForm" class="btn btn-primary" :disabled="form.processing">
            {{ form.processing ? '保存中...' : '保存' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
