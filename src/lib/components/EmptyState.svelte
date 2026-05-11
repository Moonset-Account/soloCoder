<script lang="ts">
  export let icon: string = '📭';
  export let title: string = '暂无数据';
  export let description: string = '';
  export let actionText: string = '';

  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();
</script>

<div class="empty-state">
  <div class="empty-state-icon">{icon}</div>
  <div class="empty-state-title">{title}</div>
  {#if description}
    <div class="empty-state-description">{description}</div>
  {/if}
  {#if actionText}
    <button class="btn btn-primary mt-4" onclick={() => dispatch('action')}>
      {actionText}
    </button>
  {/if}
</div>
