<script lang="ts">
  import type { ComponentType } from 'svelte';

  export let columns: {
    key: string;
    label: string;
    width?: string;
    render?: ComponentType;
    sortable?: boolean;
  }[] = [];
  
  export let data: Record<string, unknown>[] = [];
  export let loading: boolean = false;
  export let selectable: boolean = false;
  export let selectedIds: Set<string> = new Set();
  export let emptyIcon: string = '📋';
  export let emptyTitle: string = '暂无数据';
  export let emptyDescription: string = '';

  import { createEventDispatcher } from 'svelte';
  import Loading from './Loading.svelte';
  import EmptyState from './EmptyState.svelte';

  const dispatch = createEventDispatcher();

  function toggleSelect(id: string) {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    selectedIds = newSet;
    dispatch('select', selectedIds);
  }

  function toggleSelectAll() {
    if (selectedIds.size === data.length) {
      selectedIds = new Set();
    } else {
      selectedIds = new Set(data.map((d: { id?: string }) => d.id as string).filter(Boolean));
    }
    dispatch('select', selectedIds);
  }

  $: allSelected = data.length > 0 && selectedIds.size === data.length;
  $: someSelected = selectedIds.size > 0 && selectedIds.size < data.length;
</script>

<div class="card">
  <div class="table-container">
    {#if loading}
      <div class="p-8">
        <Loading />
      </div>
    {:else if data.length === 0}
      <EmptyState {emptyIcon} {emptyTitle} {emptyDescription} />
    {:else}
      <table class="table">
        <thead>
          <tr>
            {#if selectable}
              <th class="w-10">
                <input 
                  type="checkbox" 
                  checked={allSelected}
                  indeterminate={someSelected}
                  on:change={toggleSelectAll}
                  class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
            {/if}
            {#each columns as column}
              <th style={column.width ? `width: ${column.width}` : ''}>{column.label}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each data as row (row.id)}
            <tr>
              {#if selectable}
                <td>
                  <input 
                    type="checkbox" 
                    checked={selectedIds.has(row.id as string)}
                    on:change={() => toggleSelect(row.id as string)}
                    class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
              {/if}
              {#each columns as column}
                <td>
                  {#if column.render}
                    <svelte:component this={column.render} {row} />
                  {:else}
                    {row[column.key] ?? '-'}
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</div>
