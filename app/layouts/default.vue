<script setup lang="ts">
const { currentUser, isAdmin, logout } = useAuth()
const route = useRoute()

const sidebarOpen = ref(false)

const navItems = [
  { path: '/', label: '仪表板', icon: '📊' },
  { path: '/shipment', label: '发件处理', icon: '📦' },
  { path: '/feedback', label: '签收反馈', icon: '✅' },
  { path: '/history', label: '历史回溯', icon: '📜' }
]

const isActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>

<template>
  <div class="layout">
    <div
      v-if="sidebarOpen"
      class="drawer-backdrop"
      style="z-index: 55;"
      @click="sidebarOpen = false"
    ></div>

    <aside :class="['sidebar', { open: sidebarOpen }]">
      <div class="sidebar-header">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-size: 1.75rem;">🚀</span>
          <div>
            <h1 style="font-size: 1rem; font-weight: 600; margin: 0;">样品追踪系统</h1>
            <p style="font-size: 0.75rem; color: #9ca3af; margin: 0;">外贸样品寄送管理</p>
          </div>
        </div>
      </div>

      <nav class="sidebar-nav">
        <NuxtLink
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          :class="['sidebar-nav-item', { active: isActive(item.path) }]"
          @click="sidebarOpen = false"
        >
          <span style="font-size: 1.25rem;">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>
    </aside>

    <main class="main-content">
      <header class="topbar">
        <div class="topbar-left">
          <button class="btn btn-outline btn-sm mobile-menu-btn" @click="sidebarOpen = !sidebarOpen">
            ☰
          </button>
          <h2 style="font-size: 1.125rem; font-weight: 600; margin: 0;">
            {{ navItems.find(i => isActive(i.path))?.label || '样品追踪系统' }}
          </h2>
        </div>

        <div class="topbar-right">
          <ClientOnly>
            <div class="user-menu">
              <span>👤</span>
              <div>
                <p style="font-size: 0.875rem; font-weight: 500; margin: 0;">{{ currentUser?.name || '-' }}</p>
                <p style="font-size: 0.75rem; color: #6b7280; margin: 0;">
                  {{ isAdmin ? '管理员' : '执行者' }}
                </p>
              </div>
            </div>
          </ClientOnly>
          <button class="btn btn-outline btn-sm" @click="logout">
            退出登录
          </button>
        </div>
      </header>

      <div class="page-content">
        <slot />
      </div>
    </main>
  </div>

  <ToastContainer />
</template>
