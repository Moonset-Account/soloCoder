<script lang="ts">
  export let message = '加载失败';
  export let onRetry: (() => void) | null = null;
</script>

<div class="flex flex-col items-center justify-center py-12 text-center">
  <div class="text-5xl mb-4">⚠️</div>
  <h3 class="text-lg font-medium text-gray-700 mb-2">出错了</h3>
  <p class="text-sm text-gray-500 max-w-xs mb-4">{message}</p>
  {#if onRetry}
    <button on:click={onRetry} class="btn btn-primary">
      重试
    </button>
  {/if}
</div>
