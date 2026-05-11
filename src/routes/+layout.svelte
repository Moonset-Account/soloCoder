<script lang="ts">
  import '$lib/app.css';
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

  onMount(() => {
    if ($page.url.pathname !== '/login') {
      userStore.fetchUser();
    }
  });

  $: isLoginPage = $page.url.pathname === '/login';
</script>

<slot />

{#if !isLoginPage}
  <ToastContainer />
{/if}
