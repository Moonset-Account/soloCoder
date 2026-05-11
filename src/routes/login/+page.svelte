<script lang="ts">
  import { goto } from '$app/navigation';
  import { login, showToast } from '$lib/stores';

  let username = '';
  let password = '';
  let loading = false;
  let error = '';

  async function handleSubmit() {
    error = '';
    if (!username || !password) {
      error = '请输入用户名和密码';
      return;
    }

    loading = true;
    const result = await login(username, password);
    loading = false;

    if (result.success) {
      showToast('success', '登录成功');
      goto('/');
    } else {
      error = result.error || '登录失败';
    }
  }
</script>

<div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
  <div class="card p-8 w-full max-w-md">
    <div class="text-center mb-8">
      <div class="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <span class="text-3xl">🚗</span>
      </div>
      <h1 class="text-2xl font-bold text-gray-900">二手车收车估价系统</h1>
      <p class="text-gray-500 mt-2">请登录您的账户</p>
    </div>

    <form on:submit|preventDefault={handleSubmit} class="space-y-4">
      {#if error}
        <div class="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      {/if}

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">用户名</label>
        <input
          type="text"
          bind:value={username}
          class="input"
          placeholder="请输入用户名"
          disabled={loading}
        />
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">密码</label>
        <input
          type="password"
          bind:value={password}
          class="input"
          placeholder="请输入密码"
          disabled={loading}
        />
      </div>

      <button
        type="submit"
        class="btn btn-primary w-full"
        disabled={loading}
      >
        {#if loading}
          <svg class="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          登录中...
        {:else}
          登录
        {/if}
      </button>
    </form>

    <div class="mt-6 p-4 bg-gray-50 rounded-lg">
      <p class="text-sm text-gray-600 font-medium mb-2">测试账户：</p>
      <div class="text-xs text-gray-500 space-y-1">
        <p>管理员：admin / admin123</p>
        <p>审核员：reviewer / reviewer123</p>
        <p>处理员：processor / processor123</p>
      </div>
    </div>
  </div>
</div>
