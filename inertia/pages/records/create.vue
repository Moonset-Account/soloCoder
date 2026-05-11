<script setup lang="ts">
import { ref, computed } from 'vue'
import { useForm, Link } from '@inertiajs/vue3'

const form = useForm({
  ph: 7.2,
  chlorine: 1.5,
  temperature: 25,
  turbidity: 1.0,
  notes: '',
  isAbnormal: false,
  abnormalReason: '',
})

const phStatus = computed(() => {
  if (form.ph < 6.5 || form.ph > 8.5) return { class: 'text-red-600', text: '异常' }
  return { class: 'text-green-600', text: '正常' }
})

const chlorineStatus = computed(() => {
  if (form.chlorine < 0.3 || form.chlorine > 5.0) return { class: 'text-red-600', text: '异常' }
  return { class: 'text-green-600', text: '正常' }
})

const temperatureStatus = computed(() => {
  if (form.temperature < 22 || form.temperature > 28) return { class: 'text-red-600', text: '异常' }
  return { class: 'text-green-600', text: '正常' }
})

const turbidityStatus = computed(() => {
  if (form.turbidity > 5) return { class: 'text-red-600', text: '异常' }
  return { class: 'text-green-600', text: '正常' }
})

const hasAnyAbnormal = computed(() => {
  return (
    form.ph < 6.5 || form.ph > 8.5 ||
    form.chlorine < 0.3 || form.chlorine > 5.0 ||
    form.temperature < 22 || form.temperature > 28 ||
    form.turbidity > 5
  )
})

const submitForm = () => {
  form.post('/records', {
    preserveScroll: true,
    onSuccess: () => {
      // form.reset() 不使用，让用户看到已保存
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
        <Link href="/records" class="nav-item active">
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
        <h1 class="page-title">新建水质记录</h1>
      </header>

      <div class="content-area">
        <div v-if="form.errors && Object.keys(form.errors).length > 0" class="error-message">
          请检查表单中的错误
        </div>

        <div v-if="hasAnyAbnormal && !form.isAbnormal" class="error-message">
          ⚠️ 检测到参数异常，请确认并填写异常原因
        </div>

        <div class="card">
          <div class="card-body">
            <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem;">
              <div class="form-group">
                <label class="form-label">
                  pH值 (正常范围: 6.5-8.5)
                  <span :class="phStatus.class" class="ml-2 font-medium">{{ phStatus.text }}</span>
                </label>
                <input 
                  type="number" 
                  step="0.01" 
                  v-model.number="form.ph" 
                  class="form-input"
                  placeholder="例如: 7.2"
                >
              </div>

              <div class="form-group">
                <label class="form-label">
                  余氯 (mg/L, 正常范围: 0.3-5.0)
                  <span :class="chlorineStatus.class" class="ml-2 font-medium">{{ chlorineStatus.text }}</span>
                </label>
                <input 
                  type="number" 
                  step="0.01" 
                  v-model.number="form.chlorine" 
                  class="form-input"
                  placeholder="例如: 1.5"
                >
              </div>

              <div class="form-group">
                <label class="form-label">
                  水温 (°C, 正常范围: 22-28)
                  <span :class="temperatureStatus.class" class="ml-2 font-medium">{{ temperatureStatus.text }}</span>
                </label>
                <input 
                  type="number" 
                  step="0.1" 
                  v-model.number="form.temperature" 
                  class="form-input"
                  placeholder="例如: 25"
                >
              </div>

              <div class="form-group">
                <label class="form-label">
                  浊度 (正常范围: ≤ 5)
                  <span :class="turbidityStatus.class" class="ml-2 font-medium">{{ turbidityStatus.text }}</span>
                </label>
                <input 
                  type="number" 
                  step="0.01" 
                  v-model.number="form.turbidity" 
                  class="form-input"
                  placeholder="例如: 1.0"
                >
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">备注</label>
              <textarea 
                v-model="form.notes" 
                class="form-input form-textarea"
                placeholder="添加备注信息..."
              ></textarea>
            </div>

            <div class="form-group">
              <label class="flex items-center gap-2">
                <input type="checkbox" v-model="form.isAbnormal" class="w-4 h-4">
                <span class="font-medium">标记为异常</span>
              </label>
            </div>

            <div v-if="form.isAbnormal || hasAnyAbnormal" class="form-group">
              <label class="form-label">异常原因</label>
              <textarea 
                v-model="form.abnormalReason" 
                class="form-input form-textarea"
                placeholder="请描述异常原因..."
              ></textarea>
            </div>

            <div class="flex gap-2 justify-end">
              <Link href="/records" class="btn btn-secondary">取消</Link>
              <button @click="submitForm" class="btn btn-primary" :disabled="form.processing">
                {{ form.processing ? '保存中...' : '保存记录' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
