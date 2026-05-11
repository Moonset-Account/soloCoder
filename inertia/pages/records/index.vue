<script setup lang="ts">
import { computed } from 'vue'
import { Link, usePage, router } from '@inertiajs/vue3'

const page = usePage()
const props = page.props as any

const records = computed(() => props.records?.data || [])

const stats = computed(() => ({
  todayTotal: props.stats?.todayTotal?.[0]?.total || 0,
  abnormalCount: props.stats?.abnormalCount?.[0]?.total || 0,
}))

const getStatusBadge = (isAbnormal: boolean) => {
  return isAbnormal ? { class: 'badge-danger', text: '异常' } : { class: 'badge-success', text: '正常' }
}

const goToCreate = () => {
  router.visit('/records/create')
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
        <h1 class="page-title">水质记录</h1>
        <div class="flex gap-2">
          <button @click="goToCreate" class="btn btn-primary">
            + 新建记录
          </button>
        </div>
      </header>

      <div class="content-area">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">今日记录数</span>
              <span class="stat-icon" style="background: #dbeafe;">📝</span>
            </div>
            <div class="stat-value">{{ stats.todayTotal }}</div>
          </div>

          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-title">异常记录数</span>
              <span class="stat-icon" style="background: #fee2e2;">⚠️</span>
            </div>
            <div class="stat-value">{{ stats.abnormalCount }}</div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">水质记录列表</h2>
          </div>
          <div class="card-body">
            <div v-if="records.length === 0" class="empty-state">
              <div class="empty-state-icon">📋</div>
              <div class="empty-state-text">暂无水质记录</div>
              <button @click="goToCreate" class="btn btn-primary mt-4">
                创建第一条记录
              </button>
            </div>
            <div v-else>
              <table class="table">
                <thead>
                  <tr>
                    <th>记录时间</th>
                    <th>pH值</th>
                    <th>余氯(mg/L)</th>
                    <th>温度(°C)</th>
                    <th>浊度</th>
                    <th>操作员</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="record in records" :key="record.id">
                    <td>{{ record.recorded_at }}</td>
                    <td>{{ record.ph }}</td>
                    <td>{{ record.chlorine }}</td>
                    <td>{{ record.temperature }}</td>
                    <td>{{ record.turbidity }}</td>
                    <td>{{ record.operator?.full_name || '未知' }}</td>
                    <td>
                      <span class="badge" :class="getStatusBadge(record.is_abnormal).class">
                        {{ getStatusBadge(record.is_abnormal).text }}
                      </span>
                    </td>
                    <td>
                      <Link :href="`/records/${record.id}`" class="btn btn-sm btn-secondary">
                        查看详情
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
