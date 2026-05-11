<script setup lang="ts">
import { computed } from 'vue'
import { Link, usePage } from '@inertiajs/vue3'

const page = usePage()
const props = page.props as any

const record = computed(() => props.record)

const getStatusBadge = (isAbnormal: boolean) => {
  return isAbnormal ? { class: 'badge-danger', text: '异常' } : { class: 'badge-success', text: '正常' }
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
        <h1 class="page-title">水质记录详情</h1>
      </header>

      <div class="content-area">
        <div v-if="!record" class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-text">记录不存在</div>
          <Link href="/records" class="btn btn-primary mt-4">返回列表</Link>
        </div>
        <div v-else>
          <div class="card mb-4">
            <div class="card-header">
              <h2 class="card-title">基本信息</h2>
              <span class="badge" :class="getStatusBadge(record.is_abnormal).class">
                {{ getStatusBadge(record.is_abnormal).text }}
              </span>
            </div>
            <div class="card-body">
              <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem;">
                <div>
                  <div class="text-sm text-secondary mb-1">记录时间</div>
                  <div class="font-medium">{{ record.recorded_at }}</div>
                </div>
                <div>
                  <div class="text-sm text-secondary mb-1">操作员</div>
                  <div class="font-medium">{{ record.operator?.full_name || '未知' }}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="card mb-4">
            <div class="card-header">
              <h2 class="card-title">水质参数</h2>
            </div>
            <div class="card-body">
              <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem;">
                <div class="stat-card">
                  <div class="stat-title mb-2">pH值</div>
                  <div class="stat-value">{{ record.ph }}</div>
                  <div class="text-sm text-secondary">正常范围: 6.5-8.5</div>
                </div>
                <div class="stat-card">
                  <div class="stat-title mb-2">余氯 (mg/L)</div>
                  <div class="stat-value">{{ record.chlorine }}</div>
                  <div class="text-sm text-secondary">正常范围: 0.3-5.0</div>
                </div>
                <div class="stat-card">
                  <div class="stat-title mb-2">水温 (°C)</div>
                  <div class="stat-value">{{ record.temperature }}</div>
                  <div class="text-sm text-secondary">正常范围: 22-28</div>
                </div>
                <div class="stat-card">
                  <div class="stat-title mb-2">浊度</div>
                  <div class="stat-value">{{ record.turbidity }}</div>
                  <div class="text-sm text-secondary">正常范围: ≤ 5</div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="record.notes || record.is_abnormal" class="card mb-4">
            <div class="card-header">
              <h2 class="card-title">备注信息</h2>
            </div>
            <div class="card-body">
              <div v-if="record.notes" class="mb-4">
                <div class="text-sm text-secondary mb-1">备注</div>
                <div>{{ record.notes }}</div>
              </div>
              <div v-if="record.is_abnormal">
                <div class="text-sm text-secondary mb-1">异常原因</div>
                <div class="text-red-600">{{ record.abnormal_reason || '未填写' }}</div>
              </div>
            </div>
          </div>

          <div class="flex gap-2">
            <Link href="/records" class="btn btn-secondary">返回列表</Link>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
