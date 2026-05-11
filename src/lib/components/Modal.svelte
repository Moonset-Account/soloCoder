<script lang="ts">
  export let show: boolean;
  export let title: string;
  export let size: 'sm' | 'md' | 'lg' | 'xl' = 'md';

  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  function close() {
    dispatch('close');
  }

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  };
</script>

{#if show}
  <div class="modal-overlay" onclick={close}>
    <div 
      class="modal {sizeClasses[size]}"
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-header">
        <h3 class="text-lg font-semibold text-gray-900">{title}</h3>
        <button class="btn btn-ghost p-1" onclick={close}>
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <slot name="body" />
      <slot name="footer" />
    </div>
  </div>
{/if}
