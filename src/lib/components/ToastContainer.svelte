<script lang="ts">
  import { toastStore } from '$lib/stores/toast';

  function getToastClass(type: string) {
    switch (type) {
      case 'success':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
      case 'warning':
        return 'bg-yellow-500';
      default:
        return 'bg-blue-500';
    }
  }
</script>

<div class="toast space-y-2">
  {#each $toastStore as toast (toast.id)}
    <div class="px-4 py-3 rounded-lg text-white shadow-lg {getToastClass(toast.type)}">
      <p class="text-sm font-medium">{toast.message}</p>
    </div>
  {/each}
</div>
