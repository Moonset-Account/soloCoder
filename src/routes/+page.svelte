<script lang="ts">
  import { formatCurrency } from '$lib/utils/format';
  import { StatusLabels, CategoryLabels, asMaterialCategory, asBatchStatus } from '$lib/types';
  import type { PageData } from './$types';

  export let data: PageData;
</script>

<div class="space-y-6">
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    <div class="card">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-sm text-gray-500">原材料种类</p>
          <p class="text-2xl font-bold text-gray-800">{data.stats.totalMaterials}</p>
        </div>
        <div class="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl">
          📦
        </div>
      </div>
    </div>

    <div class="card">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-sm text-gray-500">即将过期批次</p>
          <p class="text-2xl font-bold text-yellow-600">{data.stats.warningBatches}</p>
        </div>
        <div class="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center text-2xl">
          ⚠️
        </div>
      </div>
    </div>

    <div class="card">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-sm text-gray-500">已过期批次</p>
          <p class="text-2xl font-bold text-red-600">{data.stats.expiredBatches}</p>
        </div>
        <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-2xl">
          🚨
        </div>
      </div>
    </div>

    <div class="card">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-sm text-gray-500">库存总价值</p>
          <p class="text-2xl font-bold text-green-600">{formatCurrency(data.stats.totalStockValue)}</p>
        </div>
        <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-2xl">
          💰
        </div>
      </div>
    </div>

    <div class="card">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-sm text-gray-500">本月损耗金额</p>
          <p class="text-2xl font-bold text-orange-600">{formatCurrency(data.stats.monthlyWastage)}</p>
        </div>
        <div class="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-2xl">
          📉
        </div>
      </div>
    </div>

    <div class="card">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-sm text-gray-500">库存不足物料</p>
          <p class="text-2xl font-bold text-purple-600">{data.stats.lowStockMaterials}</p>
        </div>
        <div class="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-2xl">
          ⬇️
        </div>
      </div>
    </div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="card">
      <h3 class="text-lg font-semibold mb-4">主要原材料</h3>
      <div class="table-container">
        <table class="w-full">
          <thead>
            <tr>
              <th class="table-header">名称</th>
              <th class="table-header">分类</th>
              <th class="table-header">单价</th>
            </tr>
          </thead>
          <tbody>
            {#each data.materials as material}
              <tr>
                <td class="table-cell font-medium">{material.name}</td>
                <td class="table-cell">{CategoryLabels[asMaterialCategory(material.category)]}</td>
                <td class="table-cell">{formatCurrency(material.costPrice)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h3 class="text-lg font-semibold mb-4">最近批次</h3>
      <div class="table-container">
        <table class="w-full">
          <thead>
            <tr>
              <th class="table-header">批次号</th>
              <th class="table-header">当前数量</th>
              <th class="table-header">状态</th>
            </tr>
          </thead>
          <tbody>
            {#each data.recentBatches as batch}
              <tr>
                <td class="table-cell font-mono text-sm">{batch.batchNumber}</td>
                <td class="table-cell">{batch.currentQuantity.toFixed(2)}</td>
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
</div>
