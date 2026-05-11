<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import dayjs from 'dayjs';

  const dispatch = createEventDispatcher<{
    change: { startDate: string; endDate: string };
  }>();

  export let startDate: string = '';
  export let endDate: string = '';

  const presets = [
    { label: '近7天', days: 7 },
    { label: '近30天', days: 30 },
    { label: '近3个月', days: 90 },
    { label: '近6个月', days: 180 }
  ];

  function applyPreset(days: number) {
    endDate = dayjs().format('YYYY-MM-DD');
    startDate = dayjs().subtract(days, 'day').format('YYYY-MM-DD');
    dispatchChange();
  }

  function dispatchChange() {
    dispatch('change', { startDate, endDate });
  }
</script>

<div class="flex flex-wrap items-center gap-3">
  <div class="flex items-center gap-2">
    <input
      type="date"
      class="input w-auto"
      bind:value={startDate}
      on:change={dispatchChange}
    />
    <span class="text-gray-400">至</span>
    <input
      type="date"
      class="input w-auto"
      bind:value={endDate}
      on:change={dispatchChange}
    />
  </div>
  <div class="flex gap-1">
    {#each presets as preset}
      <button
        type="button"
        class="btn btn-secondary text-xs"
        on:click={() => applyPreset(preset.days)}
      >
        {preset.label}
      </button>
    {/each}
  </div>
</div>
