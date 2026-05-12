<script lang="ts">
  import { goto } from '$app/navigation';

  let email = 'admin@cafe.com';
  let password = 'admin123';
  let error = '';
  let loading = false;

  async function handleLogin() {
    loading = true;
    error = '';
    
    try {
      await goto('/');
    } catch (e) {
      error = '登录失败，请重试';
    } finally {
      loading = false;
    }
  }
</script>

<div class="min-h-screen flex items-center justify-center bg-cafe-light">
  <div class="card w-full max-w-md">
    <div class="text-center mb-8">
      <h1 class="text-2xl font-bold text-cafe-dark">☕ 咖啡厅库存管理系统</h1>
      <p class="text-gray-500 mt-2">请登录您的账户</p>
    </div>

    {#if error}
      <div class="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">
        {error}
      </div>
    {/if}

    <form on:submit|preventDefault={handleLogin} class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">邮箱</label>
        <input
          type="email"
          bind:value={email}
          class="input-field"
          placeholder="请输入邮箱"
          required
        />
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">密码</label>
        <input
          type="password"
          bind:value={password}
          class="input-field"
          placeholder="请输入密码"
          required
        />
      </div>

      <button
        type="submit"
        class="btn-primary w-full"
        disabled={loading}
      >
        {loading ? '登录中...' : '登录'}
      </button>
    </form>

    <div class="mt-6 pt-6 border-t border-gray-100">
      <p class="text-xs text-gray-500 mb-2">演示账号：</p>
      <div class="text-xs text-gray-600 space-y-1">
        <p>管理员：admin@cafe.com / admin123</p>
        <p>仓储：warehouse@cafe.com / warehouse123</p>
        <p>员工：staff@cafe.com / staff123</p>
      </div>
    </div>
  </div>
</div>
