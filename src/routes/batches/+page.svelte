<script lang="ts">
  import { StatusLabels, asBatchStatus } from '$lib/types';
  import { formatDate, formatCurrency, getDaysUntilExpiry } from '$lib/utils/format';
  import type { PageData } from './$types';

  export let data: PageData;
  
  let selectedStatus = '';
  let searchQuery = '';
  let daysFilter = '';

  $: filteredBatches = data.batches.filter(b => {
    const matchStatus = !selectedStatus || b.status === selectedStatus;
    const matchSearch = !searchQuery || 
      b.material.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.batchNumber.toLowerCase().includes(searchQuery.toLowerCase());
    
    const daysLeft = getDaysUntilExpiry(b.expiryDate);
    let matchDays = true;
    if (daysFilter === '7') matchDays = daysLeft <= 7 && daysLeft > 0;
    else if (daysFilter === '30') matchDays = daysLeft <= 30 && daysLeft > 0;
    else if (daysFilter === 'expired') matchDays = daysLeft <= 0;
    
    return matchStatus && matchSearch && matchDays;
  });
</script>

<div class="space-y-6">
  <div class="card">
    <div class="flex flex-col md:flex-row gap-4 items-start md:items-center">
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="搜索批次号或原材料..."
        class="input-field md:max-w-xs"
      />
      <select bind:value={selectedStatus} class="input-field md:max-w-xs">
        <option value="">全部状态</option>
        <option value="NORMAL">正常</option>
        <option value="WARNING">即将过期</option>
        <option value="EXPIRED">已过期</option>
        <option value="USED_UP">已用完</option>
      </select>
      <select bind:value={daysFilter} class="input-field md:max-w-xs">
        <option value="">有效期筛选</option>
        <option value="7">7天内过期</option>
        <option value="30">30天内过期</option>
        <option value="expired">已过期</option>
      </select>
    </div>
  </div>

  <div class="card">
    <div class="table-container">
      <table class="w-full">
        <thead>
          <tr>
            <th class="table-header">批次号</th>
            <th class="table-header">原材料</th>
            <th class="table-header">原始数量</th>
            <th class="table-header">当前数量</th>
            <th class="table-header">单价</th>
            <th class="table-header">有效期</th>
            <th class="table-header">剩余天数</th>
            <th class="table-header">状态</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredBatches as batch}
            {@const daysLeft = getDaysUntilExpiry(batch.expiryDate)}
            <tr class:bg-yellow-50={daysLeft > 0 && daysLeft <= 7} class:bg-red-50={daysLeft <= 0}>
              <td class="table-cell font-mono text-sm font-medium">{batch.batchNumber}</td>
              <td class="table-cell">{batch.material.name}</td>
              <td class="table-cell">{batch.quantity.toFixed(2)}</td>
              <td class="table-cell">{batch.currentQuantity.toFixed(2)}</td>
              <td class="table-cell">{formatCurrency(batch.unitCost)}</td>
              <td class="table-cell">{formatDate(batch.expiryDate)}</td>
              <td class="table-cell" class:text-red-600={daysLeft <= 7} class:text-yellow-600={daysLeft > 7 && daysLeft <= 30}>
                {daysLeft} 天
              </td>
              <td class="table-cell">
                <span class={
                  batch.status === 'NORMAL' ? 'badge-normal' :
                  batch.status === 'WARNING' ? 'badge-warning' :
                  batch.status === 'EXPIRED' ? 'badge-expired' :
                  'badge-used'
                }>
                  {StatusLabels[asBatchStatus(batch.status)]}
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
