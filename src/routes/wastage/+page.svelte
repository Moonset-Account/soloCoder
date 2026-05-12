<script lang="ts">
  import { WastageReasonLabels, asWastageReason } from '$lib/types';
  import { formatDateTime, formatCurrency } from '$lib/utils/format';
  import type { PageData } from './$types';

  export let data: PageData;
  
  let selectedReason = '';
  let searchQuery = '';

  $: filteredLogs = data.wastageLogs.filter(log => {
    const matchReason = !selectedReason || log.reason === selectedReason;
    const matchSearch = !searchQuery || 
      log.material.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchReason && matchSearch;
  });

  $: totalWastage = data.wastageLogs.reduce((sum, log) => sum + log.totalCost, 0);
</script>

<div class="space-y-6">
  <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
    <div class="card">
      <p class="text-sm text-gray-500">总损耗金额</p>
      <p class="text-2xl font-bold text-red-600">{formatCurrency(totalWastage)}</p>
    </div>
    {#each data.summary as item}
      <div class="card">
        <p class="text-sm text-gray-500">{WastageReasonLabels[asWastageReason(item.reason)]}</p>
        <p class="text-xl font-bold text-gray-800">{formatCurrency(item._sum.totalCost || 0)}</p>
      </div>
    {/each}
  </div>

  <div class="card">
    <div class="flex flex-col md:flex-row gap-4 items-start md:items-center">
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="搜索原材料..."
        class="input-field md:max-w-xs"
      />
      <select bind:value={selectedReason} class="input-field md:max-w-xs">
        <option value="">全部原因</option>
        <option value="EXPIRED">过期</option>
        <option value="DAMAGED">损坏</option>
        <option value="QUALITY_ISSUE">质量问题</option>
        <option value="OVER_PRODUCTION">生产过量</option>
        <option value="OTHER">其他</option>
      </select>
    </div>
  </div>

  <div class="card">
    <div class="table-container">
      <table class="w-full">
        <thead>
          <tr>
            <th class="table-header">时间</th>
            <th class="table-header">原材料</th>
            <th class="table-header">批次号</th>
            <th class="table-header">损耗数量</th>
            <th class="table-header">损耗金额</th>
            <th class="table-header">原因</th>
            <th class="table-header">经办人</th>
            <th class="table-header">备注</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredLogs as log}
          <tr>
            <td class="table-cell text-sm">{formatDateTime(log.createdAt)}</td>
            <td class="table-cell">{log.material.name}</td>
            <td class="table-cell font-mono text-sm">{log.batch?.batchNumber || '-'}</td>
            <td class="table-cell">{log.quantity.toFixed(2)}</td>
            <td class="table-cell text-red-600">{formatCurrency(log.totalCost)}</td>
            <td class="table-cell">
              <span class="badge-expired">{WastageReasonLabels[asWastageReason(log.reason)]}</span>
            </td>
            <td class="table-cell">{log.operator?.name || '-'}</td>
            <td class="table-cell text-gray-500 text-sm">{log.remarks || '-'}</td>
          </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
