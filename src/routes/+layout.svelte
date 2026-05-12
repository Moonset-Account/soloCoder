<script lang="ts">
  import '../app.css';
  import { page } from '$app/stores';
</script>

{#if $page.url.pathname === '/login'}
  <slot />
{:else}
  <div class="min-h-screen flex">
    <nav class="w-64 bg-cafe-dark text-white flex-shrink-0 hidden md:block">
      <div class="p-6">
        <h1 class="text-xl font-bold">☕ 咖啡厅库存系统</h1>
      </div>
      <div class="space-y-1 px-3">
        <a href="/" class="block px-4 py-2 rounded-lg hover:bg-cafe-primary/50 transition-colors">
          📊 仪表盘
        </a>
        <a href="/inventory" class="block px-4 py-2 rounded-lg hover:bg-cafe-primary/50 transition-colors">
          📦 入库/盘点
        </a>
        <a href="/batches" class="block px-4 py-2 rounded-lg hover:bg-cafe-primary/50 transition-colors">
          📋 批次管理
        </a>
        <a href="/logs" class="block px-4 py-2 rounded-lg hover:bg-cafe-primary/50 transition-colors">
          📝 台账记录
        </a>
        <a href="/wastage" class="block px-4 py-2 rounded-lg hover:bg-cafe-primary/50 transition-colors">
          📉 损耗统计
        </a>
        <a href="/analytics" class="block px-4 py-2 rounded-lg hover:bg-cafe-primary/50 transition-colors">
          📈 预警分析
        </a>
      </div>
    </nav>
    
    <div class="flex-1">
      <header class="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <div class="md:hidden">
          <button class="text-cafe-dark">☰</button>
        </div>
        <h2 class="text-lg font-semibold text-gray-800">
          {#if $page.url.pathname === '/'}仪表盘{:else if $page.url.pathname === '/inventory'}入库/盘点{:else if $page.url.pathname === '/batches'}批次管理{:else if $page.url.pathname === '/logs'}台账记录{:else if $page.url.pathname === '/wastage'}损耗统计{:else if $page.url.pathname === '/analytics'}预警分析{/if}
        </h2>
        <div class="flex items-center gap-4">
          <span class="text-sm text-gray-600">欢迎，管理员</span>
          <a href="/login" class="text-sm text-red-500 hover:text-red-600">退出</a>
        </div>
      </header>
      <main class="p-6">
        <slot />
      </main>
    </div>
  </div>
{/if}
