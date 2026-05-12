<script lang="ts">
  import { page } from '$app/stores';
  import type { PageData } from './$types';
  
  export let data: PageData;
  
  let sidebarOpen = true;
  
  const navItems = [
    { path: '/', label: '称重记录', icon: '📝' },
    { path: '/analysis', label: '趋势分析', icon: '📊' }
  ];
</script>

<div class="app-container">
  <aside class="sidebar" class:closed={!sidebarOpen}>
    <div class="sidebar-header">
      <h1>🐰 实验室助手</h1>
      <button class="toggle-btn" on:click={() => sidebarOpen = !sidebarOpen}>
        {sidebarOpen ? '◀' : '▶'}
      </button>
    </div>
    
    <nav class="nav-menu">
      {#each navItems as item}
        <a href={item.path} class="nav-item" class:active={$page.url.pathname === item.path}>
          <span class="icon">{item.icon}</span>
          <span class="label">{item.label}</span>
        </a>
      {/each}
    </nav>
    
    <div class="user-info">
      <p class="user-name">{data.user?.name || '访客'}</p>
      <p class="user-role">{data.user?.role || 'VIEWER'}</p>
    </div>
  </aside>
  
  <main class="main-content">
    <slot />
  </main>
</div>

<style>
  .app-container {
    display: flex;
    min-height: 100vh;
    background: #f5f7fa;
  }
  
  .sidebar {
    width: 250px;
    background: linear-gradient(180deg, #1e3a5f 0%, #2d5a87 100%);
    color: white;
    display: flex;
    flex-direction: column;
    transition: width 0.3s ease;
  }
  
  .sidebar.closed {
    width: 70px;
  }
  
  .sidebar-header {
    padding: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid rgba(255,255,255,0.1);
  }
  
  .sidebar-header h1 {
    font-size: 18px;
    margin: 0;
  }
  
  .sidebar.closed .sidebar-header h1 {
    display: none;
  }
  
  .toggle-btn {
    background: rgba(255,255,255,0.1);
    border: none;
    color: white;
    padding: 5px 10px;
    border-radius: 5px;
    cursor: pointer;
  }
  
  .nav-menu {
    flex: 1;
    padding: 20px 0;
  }
  
  .nav-item {
    display: flex;
    align-items: center;
    padding: 15px 20px;
    color: rgba(255,255,255,0.7);
    text-decoration: none;
    transition: all 0.2s;
  }
  
  .nav-item:hover, .nav-item.active {
    background: rgba(255,255,255,0.1);
    color: white;
  }
  
  .nav-item.active {
    border-left: 3px solid #4fc3f7;
  }
  
  .icon {
    font-size: 20px;
    margin-right: 12px;
  }
  
  .sidebar.closed .label {
    display: none;
  }
  
  .sidebar.closed .nav-item {
    justify-content: center;
    padding: 15px;
  }
  
  .sidebar.closed .icon {
    margin-right: 0;
  }
  
  .user-info {
    padding: 20px;
    border-top: 1px solid rgba(255,255,255,0.1);
  }
  
  .user-name {
    margin: 0;
    font-weight: 600;
  }
  
  .user-role {
    margin: 5px 0 0 0;
    font-size: 12px;
    opacity: 0.7;
  }
  
  .sidebar.closed .user-info {
    display: none;
  }
  
  .main-content {
    flex: 1;
    overflow-x: auto;
  }
  
  @media (max-width: 768px) {
    .sidebar {
      position: fixed;
      left: 0;
      top: 0;
      height: 100vh;
      z-index: 100;
      transform: translateX(-100%);
    }
    
    .sidebar:not(.closed) {
      transform: translateX(0);
    }
    
    .main-content {
      margin-left: 0;
    }
  }
</style>
