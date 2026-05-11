<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { currentUser, toasts, removeToast, fetchCurrentUser } from '$lib/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';

  let showSidebar = false;

  onMount(async () => {
    await fetchCurrentUser();
  });

  $: isLoginPage = $page.url.pathname === '/login';
</script>

{#if $currentUser && !isLoginPage}
  <div class="min-h-screen flex flex-col">
    <Navbar bind:showSidebar />
    <div class="flex flex-1">
      <Sidebar bind:showSidebar />
      <main class="flex-1 p-4 sm:p-6 lg:p-8">
        <slot />
      </main>
    </div>
  </div>
{:else}
  <slot />
{/if}

<div class="toast">
  {#each $toasts as toast (toast.id)}
    <div 
      class="toast-item toast-{toast.type} cursor-pointer"
      onclick={() => removeToast(toast.id)}
    >
      {#if toast.type === 'success'}✅{:else if toast.type === 'error'}❌{:else if toast.type === 'warning'}⚠️{:else}ℹ️{/if}
      <span>{toast.message}</span>
    </div>
  {/each}
</div>
