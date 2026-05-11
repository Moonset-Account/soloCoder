<script lang="ts">
  import { currentUser, logout, isAdmin } from '$lib/stores';
  import { USER_ROLES } from '$lib/constants';
  import { goto } from '$app/navigation';

  export let showSidebar: boolean;

  async function handleLogout() {
    await logout();
    goto('/login');
  }
</script>

<header class="bg-white border-b border-gray-200 sticky top-0 z-40">
  <div class="flex items-center justify-between h-16 px-4 sm:px-6">
    <div class="flex items-center gap-4">
      <button 
        class="lg:hidden btn btn-ghost p-2"
        onclick={() => showSidebar = !showSidebar}
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <span class="text-white font-bold text-lg">🚗</span>
        </div>
        <h1 class="text-lg font-semibold text-gray-900 hidden sm:block">二手车收车估价系统</h1>
      </div>
    </div>
    
    <div class="flex items-center gap-4">
      {#if $currentUser}
        <div class="flex items-center gap-3">
          <span class="hidden sm:inline text-sm text-gray-600">
            <span class="badge {USER_ROLES[$currentUser.role as keyof typeof USER_ROLES]?.bgColor || 'bg-gray-100'} {USER_ROLES[$currentUser.role as keyof typeof USER_ROLES]?.color || 'text-gray-600'}">
              {USER_ROLES[$currentUser.role as keyof typeof USER_ROLES]?.label || $currentUser.role}
            </span>
          </span>
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span class="text-blue-600 font-medium text-sm">
                {$currentUser.name.charAt(0)}
              </span>
            </div>
            <span class="hidden md:inline text-sm font-medium text-gray-700">{$currentUser.name}</span>
          </div>
          <button class="btn btn-ghost" onclick={handleLogout}>
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span class="hidden sm:inline ml-1">退出</span>
          </button>
        </div>
      {/if}
    </div>
  </div>
</header>
