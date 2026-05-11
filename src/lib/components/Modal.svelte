<script lang="ts">
  import { onMount } from 'svelte';

  export let open = false;
  export let title = '';
  export let onClose: (() => void) | null = null;

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget && onClose) {
      onClose();
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && onClose) {
      onClose();
    }
  }

  onMount(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  });
</script>

{#if open}
  <div
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby={title ? 'modal-title' : undefined}
    on:click={handleBackdropClick}
    on:keydown={(e) => e.key === 'Escape' && onClose && onClose()}
    tabindex="0"
  >
    <div class="modal" role="document">
      {#if title}
        <div class="card-header">
          <h3 id="modal-title" class="text-lg font-semibold text-gray-900">{title}</h3>
          {#if onClose}
            <button
              type="button"
              on:click={onClose}
              class="text-gray-400 hover:text-gray-600 p-1"
              aria-label="关闭"
            >
              ✕
            </button>
          {/if}
        </div>
      {/if}
      <div class="card-body">
        <slot />
      </div>
    </div>
  </div>
{/if}
