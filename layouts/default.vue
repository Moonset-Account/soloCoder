<script setup lang="ts">
const authStore = useAuthStore()
const route = useRoute()

const showSidebar = computed(() => {
  return authStore.isAuthenticated && route.name !== 'login'
})

const navItems = [
  { name: 'weighing', label: '称重录入', icon: '⚖️', path: '/weighing' },
  { name: 'stats', label: '统计查询', icon: '📊', path: '/stats' }
]

const isActive = (path: string) => {
  return route.path === path || route.path.startsWith(path + '/')
}

async function handleLogout() {
  await authStore.logout()
  await navigateTo('/login')
}
</script>

<template>
  <div v-if="!showSidebar">
    <slot />
  </div>
  
  <div v-else class="flex min-h-screen bg-gray-50">
    <aside class="w-64 bg-white border-r border-gray-200 flex-shrink-0 hidden md:block">
      <div class="p-6 border-b border-gray-200">
        <h1 class="text-xl font-bold text-primary-700">🍎 果园直发</h1>
        <p class="text-xs text-gray-500 mt-1">称重贴标一体化工具</p>
      </div>
      
      <nav class="p-4 space-y-2">
        <NuxtLink
          v-for="item in navItems"
          :key="item.name"
          :to="item.path"
          class="flex items-center gap-3 px-4 py-3 rounded-lg transition-colors"
          :class="isActive(item.path) ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-600 hover:bg-gray-50'"
        >
          <span class="text-lg">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>
      
      <div class="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
        <div class="mb-3">
          <p class="text-sm font-medium text-gray-700">{{ authStore.userName }}</p>
          <p class="text-xs text-gray-500">
            {{ authStore.isAdmin ? '管理员' : '执行者' }}
          </p>
        </div>
        <button
          @click="handleLogout"
          class="w-full text-left px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
        >
          退出登录
        </button>
      </div>
    </aside>
    
    <main class="flex-1 overflow-auto">
      <slot />
    </main>
  </div>
</template>
