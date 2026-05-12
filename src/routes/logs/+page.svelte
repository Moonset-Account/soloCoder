<script lang="ts">
  import { ChangeTypeLabels, asStockChangeType } from '$lib/types';
  import { formatDateTime, formatCurrency } from '$lib/utils/format';
  import type { PageData } from './$types';

  export let data: PageData;
  
  let selectedType = '';
  let searchQuery = '';

  $: filteredLogs = data.logs.filter(log => {
    const matchType = !selectedType || log.changeType === selectedType;
    const matchSearch = !searchQuery || 
      log.material.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.referenceNo?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchSearch;
  });
</script>

<div class="space-y-6">
  <div class="card">
    <div class="flex flex-col md:flex-row gap-4 items-start md:items-center">
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="搜索原材料或单据号..."
        class="input-field md:max-w-xs"
      />
      <select bind:value={selectedType} class="input-field md:max-w-xs">
        <option value="">全部类型</option>
        <option value="INBOUND">入库</option>
        <option value="OUTBOUND">出库</option>
        <option value="ADJUSTMENT">调整</option>
        <option value="TRANSFER">调拨</option>
      </select>
    </div>
  </div>

  <div class="card">
    <div class="table-container">
      <table class="w-full">
        <thead>
          <tr>
            <th class="table-header">时间</th>
            <th class="table-header">类型</th>
            <th class="table-header">原材料</th>
            <th class="table-header">批次号</th>
            <th class="table-header">数量变化</th>
            <th class="table-header">金额</th>
            <th class="table-header">经办人</th>
            <th class="table-header">备注</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredLogs as log}
            <tr>
              <td class="table-cell text-sm">{formatDateTime(log.createdAt)}</td>
              <td class="table-cell">
                <span class={
                  log.changeType === 'INBOUND' ? 'badge-normal' :
                  log.changeType === 'OUTBOUND' ? 'badge-warning' :
                  'badge-used'
                }>
                  {ChangeTypeLabels[asStockChangeType(log.changeType)]}
                </span>
              </td>
              <td class="table-cell">{log.material.name}</td>
              <td class="table-cell font-mono text-sm">{log.batch?.batchNumber || '-'}</td>
              <td class="table-cell" class:text-green-600={log.quantity > 0} class:text-red-600={log.quantity < 0}>
                {log.quantity > 0 ? '+' : ''}{log.quantity.toFixed(2)}
              </td>
              <td class="table-cell">{log.totalCost ? formatCurrency(log.totalCost) : '-'}</td>
              <td class="table-cell">{log.operator?.name || '-'}</td>
              <td class="table-cell text-gray-500 text-sm">{log.remarks || '-'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
