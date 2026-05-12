<template>
  <div>
    <NuxtRouteAnnouncer />
    <header class="header">
      <div class="container">
        <div class="header-content">
          <div class="header-title">📦 跨境小包地址清洗工具</div>
          <nav class="nav">
            <NuxtLink to="/" class="nav-link" active-class="active">批量处理</NuxtLink>
            <NuxtLink to="/exceptions" class="nav-link" active-class="active">异常明细</NuxtLink>
            <NuxtLink to="/print-queue" class="nav-link" active-class="active">打印队列</NuxtLink>
            <NuxtLink to="/audit" class="nav-link" active-class="active">审计日志</NuxtLink>
          </nav>
          <div class="user-badge">
            <span>{{ user.fullName }}</span>
            <select 
              :value="user.role" 
              @change="switchRole(($event.target as HTMLSelectElement).value as any)"
              style="background: rgba(255,255,255,0.2); border: none; color: white; padding: 4px 8px; border-radius: 4px;"
            >
              <option value="admin" style="color: #333;">管理员</option>
              <option value="operator" style="color: #333;">处理人员</option>
              <option value="reviewer" style="color: #333;">审核人员</option>
            </select>
          </div>
        </div>
      </div>
    </header>
    <main class="main">
      <div class="container">
        <NuxtPage />
      </div>
    </main>
    <div v-if="toasts.length">
      <div v-for="toast in toasts" :key="toast.id" :class="['toast', `toast-${toast.type}`]">
        {{ toast.message }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { user, switchRole } = useAuth()
const { toasts } = useToast()
</script>
