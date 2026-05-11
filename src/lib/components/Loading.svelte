<script lang="ts">
  export let message = '加载中...';
</script>

<div class="flex flex-col items-center justify-center py-12">
  <div class="loading-spinner"></div>
  <p class="mt-4 text-gray-500 text-sm">{message}</p>
</div>
