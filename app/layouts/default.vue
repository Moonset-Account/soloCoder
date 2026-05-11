<template>
  <div v-if="auth.state.isAuthenticated" class="app-container">
    <aside class="sidebar" :class="{ 'sidebar-open': sidebarOpen }">
      <div class="sidebar-header">
        <div class="logo">📦</div>
        <span class="app-name">物流库存管理</span>
        <button class="sidebar-toggle mobile-only" @click="sidebarOpen = !sidebarOpen">
          {{ sidebarOpen ? '×' : '≡' }}
        </button>
      </div>
      
      <nav class="nav-menu">
        <router-link to="/" class="nav-item" exact-active-class="nav-item-active" @click="closeSidebar">
          <span class="nav-icon">📊</span>
          <span class="nav-text">仪表盘</span>
        </router-link>
        
        <router-link to="/inventory" class="nav-item" active-class="nav-item-active" @click="closeSidebar">
          <span class="nav-icon">📦</span>
          <span class="nav-text">入库/盘点</span>
        </router-link>
        
        <router-link to="/batches" class="nav-item" active-class="nav-item-active" @click="closeSidebar">
          <span class="nav-icon">📋</span>
          <span class="nav-text">批次管理</span>
        </router-link>
        
        <router-link to="/inventory-records" class="nav-item" active-class="nav-item-active" @click="closeSidebar">
          <span class="nav-icon">📝</span>
          <span class="nav-text">库存变更记录</span>
        </router-link>
        
        <router-link to="/alerts" class="nav-item" active-class="nav-item-active" @click="closeSidebar">
          <span class="nav-icon">⚠️</span>
          <span class="nav-text">预警分析</span>
        </router-link>
        
        <router-link to="/costs" class="nav-item" active-class="nav-item-active" @click="closeSidebar">
          <span class="nav-icon">💰</span>
          <span class="nav-text">成本统计</span>
        </router-link>
        
        <router-link to="/replenishment" class="nav-item" active-class="nav-item-active" @click="closeSidebar">
          <span class="nav-icon">📈</span>
          <span class="nav-text">补货建议</span>
        </router-link>
      </nav>
    </aside>
    
    <div class="main-content" :class="{ 'sidebar-collapsed': !sidebarOpen }">
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="menu-toggle" @click="sidebarOpen = !sidebarOpen">
            {{ sidebarOpen ? '≡' : '≡' }}
          </button>
          <h1 class="page-title">{{ pageTitle }}</h1>
        </div>
        
        <div class="top-bar-right">
          <div class="user-info">
            <span class="user-name">{{ auth.state.user?.name }}</span>
            <span class="user-role" :class="`role-${auth.state.user?.role}`">
              {{ roleText }}
            </span>
            <button class="btn btn-sm btn-outline" @click="handleLogout">退出</button>
          </div>
        </div>
      </header>
      
      <main class="content">
        <slot />
      </main>
    </div>
    
    <div v-if="sidebarOpen" class="sidebar-overlay mobile-only" @click="sidebarOpen = false"></div>
  </div>
  
  <div v-else>
    <NuxtPage />
  </div>
</template>

<script setup>
const auth = useAuth()
const router = useRouter()
const route = useRoute()

const sidebarOpen = ref(true)

const pageTitle = computed(() => {
  const titles: Record<string, string> = {
    '/': '仪表盘',
    '/inventory': '入库/盘点管理',
    '/batches': '批次管理',
    '/inventory-records': '库存变更记录',
    '/alerts': '预警分析',
    '/costs': '成本统计',
    '/replenishment': '补货建议'
  }
  return titles[route.path] || '物流库存管理系统'
})

const roleText = computed(() => {
  const roles: Record<string, string> = {
    'admin': '管理员',
    'warehouse': '仓库管理员',
    'operator': '执行人员'
  }
  return roles[auth.state.user?.role || ''] || '用户'
})

const closeSidebar = () => {
  if (window.innerWidth < 768) {
    sidebarOpen.value = false
  }
}

const handleLogout = () => {
  auth.logout()
  router.push('/login')
}

watch(() => route.path, () => {
  if (!auth.state.isAuthenticated && route.path !== '/login') {
    router.push('/login')
  }
})
</script>

<style scoped>
.app-container {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 240px;
  background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
  color: white;
  transition: all 0.3s ease;
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  font-size: 28px;
}

.app-name {
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
}

.sidebar-toggle {
  margin-left: auto;
  background: none;
  border: none;
  color: white;
  font-size: 24px;
  cursor: pointer;
}

.nav-menu {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  border-radius: 8px;
  margin-bottom: 4px;
  transition: all 0.2s;
  white-space: nowrap;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-item-active {
  background: var(--primary-color);
  color: white;
}

.nav-icon {
  font-size: 18px;
}

.nav-text {
  font-size: 14px;
  font-weight: 500;
}

.main-content {
  flex: 1;
  margin-left: 240px;
  transition: margin-left 0.3s ease;
}

.sidebar-collapsed .main-content {
  margin-left: 60px;
}

.top-bar {
  background: white;
  padding: 16px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 50;
}

.top-bar-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.menu-toggle {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  padding: 4px;
  color: var(--text-secondary);
}

.page-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
}

.top-bar-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-name {
  font-weight: 500;
  color: var(--text-primary);
}

.user-role {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.role-admin {
  background: #fef3c7;
  color: #92400e;
}

.role-warehouse {
  background: #dbeafe;
  color: #1e40af;
}

.role-operator {
  background: #d1fae5;
  color: #065f46;
}

.content {
  padding: 24px;
  min-height: calc(100vh - 73px);
}

.sidebar-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 99;
}

@media (max-width: 768px) {
  .sidebar {
    left: -240px;
  }
  
  .sidebar-open {
    left: 0;
  }
  
  .main-content {
    margin-left: 0 !important;
  }
  
  .top-bar {
    padding: 12px 16px;
  }
  
  .page-title {
    font-size: 16px;
  }
  
  .content {
    padding: 16px;
  }
  
  .user-name {
    display: none;
  }
  
  .user-role {
    display: none;
  }
}
</style>
