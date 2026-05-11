<script lang="ts">
  import { page } from '$app/stores';
  import { currentUser, isAdmin, isReviewer } from '$lib/stores';
  import { goto } from '$app/navigation';

  export let showSidebar: boolean;

  const navItems = [
    { path: '/', label: '仪表盘', icon: '📊', roles: ['ADMIN', 'REVIEWER', 'PROCESSOR'] },
    { path: '/vehicles', label: '车辆管理', icon: '🚗', roles: ['ADMIN', 'REVIEWER', 'PROCESSOR'] },
    { path: '/analytics', label: '成本利润分析', icon: '💰', roles: ['ADMIN', 'REVIEWER'] },
    { path: '/expenses', label: '费用管理', icon: '📋', roles: ['ADMIN', 'REVIEWER', 'PROCESSOR'] },
    { path: '/audits', label: '操作日志', icon: '📝', roles: ['ADMIN', 'REVIEWER'] }
  ];

  function handleNav(path: string) {
    goto(path);
    if (window.innerWidth < 1024) {
      showSidebar = false;
    }
  }

  $: filteredNavItems = navItems.filter(item => 
    item.roles.includes($currentUser?.role || '')
  );
</script>

{#if showSidebar}
  <div 
    class="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
    onclick={() => showSidebar = false}
  />
{/if}

<aside 
  class="
    fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200
    {showSidebar ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
    {showSidebar ? 'block' : 'hidden lg:block'}
  "
>
  <div class="h-16 lg:hidden flex items-center px-4 border-b border-gray-200">
    <h1 class="text-lg font-semibold text-gray-900">二手车收车估价系统</h1>
  </div>
  
  <nav class="p-4 space-y-1">
    {#each filteredNavItems as item}
      <button
        class="nav-item {$page.url.pathname === item.path || ($page.url.pathname.startsWith(item.path) && item.path !== '/') ? 'nav-item-active' : 'nav-item-inactive'}"
        onclick={() => handleNav(item.path)}
      >
        <span class="text-xl">{item.icon}</span>
        <span>{item.label}</span>
        {#if item.path === '/vehicles' && $page.url.pathname.startsWith(item.path) && $page.url.pathname !== item.path}
          <span class="ml-auto text-xs text-gray-400">›</span>
        {/if}
      </button>
    {/each}
  </nav>
</aside>
