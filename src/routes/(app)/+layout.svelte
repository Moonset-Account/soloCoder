<script lang="ts">
  import { page } from '$app/stores';
  import { userStore } from '$lib/stores/user';
  import ToastContainer from '$lib/components/ToastContainer.svelte';
  import { onMount } from 'svelte';

  let isMobileMenuOpen = false;

  const navItems = [
    { path: '/', label: '会员管理', icon: '👥' },
    { path: '/measurements', label: '体测数据', icon: '📊' },
    { path: '/sessions', label: '课时管理', icon: '📅' },
    { path: '/dashboard', label: '复盘看板', icon: '📈' }
  ];

  async function handleLogout() {
    await userStore.logout();
    window.location.href = '/login';
  }

  function toggleMobileMenu() {
    isMobileMenuOpen = !isMobileMenuOpen;
  }

  function isActive(path: string): boolean {
    if (path === '/') {
      return $page.url.pathname === '/';
    }
    return $page.url.pathname.startsWith(path);
  }

  onMount(() => {
    userStore.fetchUser();
  });
</script>

<div class="min-h-screen bg-gray-50 flex">
  <aside
    class="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 fixed h-full"
  >
    <div class="p-4 border-b border-gray-100">
      <div class="flex items-center gap-2">
        <span class="text-2xl">💪</span>
        <div>
          <h1 class="font-bold text-gray-900">体测系统</h1>
          <p class="text-xs text-gray-500">健身工作室</p>
        </div>
      </div>
    </div>

    <nav class="flex-1 p-4 space-y-1">
      {#each navItems as item}
        <a
          href={item.path}
          class="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors {isActive(item.path) ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}"
        >
          <span>{item.icon}</span>
          <span class="font-medium">{item.label}</span>
        </a>
      {/each}
    </nav>

    <div class="p-4 border-t border-gray-100">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-sm font-medium">
            {$userStore?.name?.charAt(0) || '?'}
          </div>
          <div>
            <p class="text-sm font-medium text-gray-900">{$userStore?.name || '用户'}</p>
            <p class="text-xs text-gray-500">
              {$userStore?.role === 'ADMIN' ? '管理员' : '值班人员'}
            </p>
          </div>
        </div>
        <button on:click={handleLogout} class="text-gray-400 hover:text-gray-600" title="退出登录">
          <span class="text-lg">🚪</span>
        </button>
      </div>
    </div>
  </aside>

  <header class="md:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-40">
    <div class="flex items-center justify-between px-4 py-3">
      <div class="flex items-center gap-2">
        <button on:click={toggleMobileMenu} class="text-xl">
          {isMobileMenuOpen ? '✕' : '☰'}
        </button>
        <span class="text-xl">💪</span>
        <h1 class="font-bold text-gray-900">体测系统</h1>
      </div>
      <button on:click={handleLogout} class="text-gray-400 hover:text-gray-600" title="退出登录">
        <span class="text-lg">🚪</span>
      </button>
    </div>
  </header>

  {#if isMobileMenuOpen}
    <div class="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true">
      <button
        type="button"
        class="absolute inset-0 bg-black/50"
        aria-label="关闭菜单"
        on:click={toggleMobileMenu}
        on:keydown={(e) => e.key === 'Escape' && toggleMobileMenu()}
      />
      <aside class="absolute left-0 top-0 bottom-0 w-64 bg-white">
        <div class="p-4 border-b border-gray-100">
          <div class="flex items-center gap-2">
            <span class="text-2xl">💪</span>
            <div>
              <h1 class="font-bold text-gray-900">体测系统</h1>
              <p class="text-xs text-gray-500">健身工作室</p>
            </div>
          </div>
        </div>
        <nav class="p-4 space-y-1">
          {#each navItems as item}
            <a
              href={item.path}
              on:click={toggleMobileMenu}
              class="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors {isActive(item.path) ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}"
            >
              <span>{item.icon}</span>
              <span class="font-medium">{item.label}</span>
            </a>
          {/each}
        </nav>
        <div class="p-4 border-t border-gray-100">
          <p class="text-sm text-gray-500">
            {$userStore?.name || '用户'}
            <span class="text-xs">
              ({$userStore?.role === 'ADMIN' ? '管理员' : '值班人员'})
            </span>
          </p>
        </div>
      </aside>
    </div>
  {/if}

  <main class="flex-1 md:ml-64 pt-16 md:pt-0">
    <div class="p-4 md:p-6 lg:p-8">
      <slot />
    </div>
  </main>
</div>

<ToastContainer />
