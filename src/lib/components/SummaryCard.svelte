<script lang="ts">
  export let title: string;
  export let value: string | number;
  export let change: number | null = null;
  export let changeLabel = '较上次';
  export let icon = '';
  export let colorClass = 'border-primary-200 bg-primary-50';
  export let positiveIsGood = true;
</script>

<div class="summary-card {colorClass}">
  <div class="flex items-start justify-between">
    <div>
      <p class="text-sm text-gray-600 mb-1">{title}</p>
      <p class="text-2xl font-bold text-gray-900">{value}</p>
      {#if change !== null}
        <p
          class="text-xs mt-1 {change === 0
            ? 'text-gray-500'
            : (positiveIsGood ? (change > 0 ? 'text-green-600' : 'text-red-600') : (change > 0 ? 'text-red-600' : 'text-green-600'))}"
        >
          {changeLabel}: {change > 0 ? '↑' : change < 0 ? '↓' : ''}{Math.abs(change).toFixed(1)}%
        </p>
      {/if}
    </div>
    {#if icon}
      <div class="text-2xl">{icon}</div>
    {/if}
  </div>
</div>
