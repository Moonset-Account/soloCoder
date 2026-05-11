<script lang="ts">
  import { userStore } from '$lib/stores/user';
  import { toastStore } from '$lib/stores/toast';
  import { goto } from '$app/navigation';

  let email = '';
  let isLoading = false;
  let error = '';

  const quickLogins = [
    { email: 'admin@fitness.com', label: '管理员', role: 'ADMIN' },
    { email: 'staff@fitness.com', label: '值班人员', role: 'STAFF' }
  ];

  async function handleLogin() {
    if (!email) {
      error = '请输入邮箱';
      return;
    }

    isLoading = true;
    error = '';

    const result = await userStore.login(email);

    isLoading = false;

    if ('error' in result) {
      error = result.error;
      toastStore.error(result.error);
    } else {
      toastStore.success(`欢迎回来，${result.user.name}！`);
      await goto('/');
    }
  }

  async function quickLogin(e: MouseEvent, loginEmail: string) {
    e.preventDefault();
    email = loginEmail;
    await handleLogin();
  }
</script>

<div class="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center p-4">
  <div class="card w-full max-w-md p-8">
    <div class="text-center mb-8">
      <div class="text-5xl mb-4">💪</div>
      <h1 class="text-2xl font-bold text-gray-900 mb-2">健身工作室体测系统</h1>
      <p class="text-gray-500">私教课体测数据跟踪工具</p>
    </div>

    {#if error}
      <div class="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">
        {error}
      </div>
    {/if}

    <form on:submit|preventDefault={handleLogin} class="space-y-4">
      <div>
        <label class="label">邮箱</label>
        <input
          type="email"
          class="input"
          bind:value={email}
          placeholder="请输入邮箱"
          required
        />
      </div>

      <button type="submit" class="btn btn-primary w-full" disabled={isLoading}>
        {#if isLoading}
          <span class="loading-spinner w-4 h-4 mr-2" />
          登录中...
        {:else}
          登录
        {/if}
      </button>
    </form>

    <div class="mt-6 pt-6 border-t border-gray-100">
      <p class="text-sm text-gray-500 mb-3 text-center">快速登录（演示账号）</p>
      <div class="grid grid-cols-2 gap-3">
        {#each quickLogins as login}
          <button
            type="button"
            class="btn btn-secondary"
            on:click={(e) => quickLogin(e, login.email)}
          >
            <span class="mr-2">{login.role === 'ADMIN' ? '👑' : '👤'}</span>
            {login.label}
          </button>
        {/each}
      </div>
      <p class="text-xs text-gray-400 mt-3 text-center">
        管理员: admin@fitness.com | 值班人员: staff@fitness.com
      </p>
    </div>
  </div>
</div>
