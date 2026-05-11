<script setup lang="ts">
import { useForm, Link, usePage } from '@inertiajs/vue3'
import { ref, computed, onMounted, onUnmounted } from 'vue'

const page = usePage()
const user = computed(() => page.props.auth?.user)

const logoutForm = useForm({})

const sidebarOpen = ref(true)
const mobileMenuOpen = ref(false)

const navigation = [
  { name: '激活码管理', href: '/license-keys', icon: 'key' },
  { name: '设备绑定', href: '/devices', icon: 'device' },
  { name: '异常记录', href: '/anomalies', icon: 'alert' },
  { name: '审计日志', href: '/audit-logs', icon: 'log' },
]

const isActive = (href: string) => page.url.startsWith(href)

const logout = () => {
  logoutForm.post(route('auth.logout'))
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case '1':
        e.preventDefault()
        window.location.href = '/license-keys'
        break
      case '2':
        e.preventDefault()
        window.location.href = '/devices'
        break
      case '3':
        e.preventDefault()
        window.location.href = '/anomalies'
        break
      case '4':
        e.preventDefault()
        window.location.href = '/audit-logs'
        break
      case 'b':
        e.preventDefault()
        sidebarOpen.value = !sidebarOpen.value
        break
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex">
    <aside
      :class="[
        'fixed inset-y-0 z-50 flex flex-col bg-white shadow-lg transition-all duration-300 lg:static lg:translate-x-0',
        sidebarOpen ? 'w-64' : 'w-20',
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      ]"
    >
      <div class="flex items-center justify-between h-16 px-4 border-b border-gray-200">
        <Link href="/" class="flex items-center space-x-3">
          <div class="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <span v-if="sidebarOpen" class="font-bold text-gray-900 whitespace-nowrap">授权管理系统</span>
        </Link>
        <button
          @click="sidebarOpen = !sidebarOpen"
          class="hidden lg:flex p-2 rounded-lg hover:bg-gray-100 text-gray-500"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>
      
      <nav class="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        <Link
          v-for="item in navigation"
          :key="item.name"
          :href="item.href"
          :class="[
            'flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
            isActive(item.href)
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          ]"
        >
          <svg class="w-5 h-5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <template v-if="item.icon === 'key'">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </template>
            <template v-else-if="item.icon === 'device'">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </template>
            <template v-else-if="item.icon === 'alert'">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </template>
            <template v-else-if="item.icon === 'log'">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </template>
          </svg>
          <span v-if="sidebarOpen">{{ item.name }}</span>
        </Link>
      </nav>
      
      <div v-if="sidebarOpen" class="p-4 border-t border-gray-200 bg-gray-50">
        <div class="text-xs text-gray-500 mb-2">键盘快捷键</div>
        <div class="text-xs text-gray-400 space-y-1">
          <div class="flex justify-between"><span>导航 1-4</span><kbd class="px-1.5 py-0.5 bg-gray-200 rounded text-gray-600">Ctrl/Cmd + 1-4</kbd></div>
          <div class="flex justify-between"><span>切换侧边栏</span><kbd class="px-1.5 py-0.5 bg-gray-200 rounded text-gray-600">Ctrl/Cmd + B</kbd></div>
        </div>
      </div>
    </aside>
    
    <div class="flex-1 flex flex-col min-w-0">
      <header class="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-40">
        <div class="flex items-center">
          <button
            @click="mobileMenuOpen = !mobileMenuOpen"
            class="lg:hidden p-2 rounded-lg hover:bg-gray-100 mr-2"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 class="text-lg font-semibold text-gray-900 hidden sm:block">{{ page.props.title || '仪表盘' }}</h1>
        </div>
        
        <div class="flex items-center space-x-4">
          <div class="hidden md:flex items-center space-x-2 text-sm text-gray-500">
            <span class="px-2 py-1 bg-gray-100 rounded text-gray-600">{{ user?.name || 'Guest' }}</span>
            <span class="px-2 py-1 bg-indigo-100 text-indigo-700 rounded">
              {{ user?.role === 'admin' ? '管理员' : user?.role === 'reviewer' ? '审核人员' : '操作人员' }}
            </span>
          </div>
          
          <button
            @click="logout"
            class="btn-secondary text-sm"
          >
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            退出
          </button>
        </div>
      </header>
      
      <main class="flex-1 p-4 lg:p-6 overflow-auto">
        <slot />
      </main>
    </div>
    
    <div
      v-if="mobileMenuOpen"
      @click="mobileMenuOpen = false"
      class="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
    />
  </div>
</template>
