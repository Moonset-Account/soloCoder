<script lang="ts">
  export let title = '暂无数据';
  export let description = '';
  export let icon = '📭';
</script>

<div class="flex flex-col items-center justify-center py-12 text-center">
  <div class="text-5xl mb-4">{icon}</div>
  <h3 class="text-lg font-medium text-gray-700 mb-2">{title}</h3>
  {#if description}
    <p class="text-sm text-gray-500 max-w-xs">{description}</p>
  {/if}
</div>
