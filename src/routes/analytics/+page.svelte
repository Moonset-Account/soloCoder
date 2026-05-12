<script lang="ts">
  import { CategoryLabels, asMaterialCategory } from '$lib/types';
  import { formatDate, formatCurrency, getDaysUntilExpiry } from '$lib/utils/format';
  import type { PageData } from './$types';

  export let data: PageData;
</script>

<div class="space-y-6">
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    <div class="card border-l-4 border-yellow-500">
      <div class="flex items-center gap-3">
        <div class="text-3xl">⚠️</div>
        <div>
          <p class="text-sm text-gray-500">即将过期批次</p>
          <p class="text-2xl font-bold text-yellow-600">{data.warningBatches.length}</p>
        </div>
      </div>
    </div>
    <div class="card border-l-4 border-red-500">
      <div class="flex items-center gap-3">
        <div class="text-3xl">🚨</div>
        <div>
          <p class="text-sm text-gray-500">已过期批次</p>
          <p class="text-2xl font-bold text-red-600">{data.expiredBatches.length}</p>
        </div>
      </div>
    </div>
    <div class="card border-l-4 border-purple-500">
      <div class="flex items-center gap-3">
        <div class="text-3xl">📉</div>
        <div>
          <p class="text-sm text-gray-500">库存不足物料</p>
          <p class="text-2xl font-bold text-purple-600">{data.lowStockMaterials.length}</p>
        </div>
      </div>
    </div>
    <div class="card border-l-4 border-green-500">
      <div class="flex items-center gap-3">
        <div class="text-3xl">📋</div>
        <div>
          <p class="text-sm text-gray-500">建议补货物料</p>
          <p class="text-2xl font-bold text-green-600">{data.replenishmentSuggestions.length}</p>
        </div>
      </div>
    </div>
  </div>

  {#if data.warningBatches.length > 0}
    <div class="card border-2 border-yellow-200">
      <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
        <span class="text-yellow-500">⚠️</span>
        即将过期批次预警
      </h3>
      <div class="table-container">
        <table class="w-full">
          <thead>
            <tr>
              <th class="table-header">批次号</th>
              <th class="table-header">原材料</th>
              <th class="table-header">当前库存</th>
              <th class="table-header">有效期</th>
              <th class="table-header">剩余天数</th>
              <th class="table-header">库存价值</th>
            </tr>
          </thead>
          <tbody>
            {#each data.warningBatches as batch}
              <tr class="bg-yellow-50">
                <td class="table-cell font-mono text-sm font-medium">{batch.batchNumber}</td>
                <td class="table-cell">{batch.material.name}</td>
                <td class="table-cell">{batch.currentQuantity.toFixed(2)}</td>
                <td class="table-cell">{formatDate(batch.expiryDate)}</td>
                <td class="table-cell text-yellow-600 font-medium">{getDaysUntilExpiry(batch.expiryDate)} 天</td>
                <td class="table-cell">{formatCurrency(batch.currentQuantity * batch.unitCost)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  {#if data.expiredBatches.length > 0}
    <div class="card border-2 border-red-200">
      <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
        <span class="text-red-500">🚨</span>
        已过期批次（请及时处理报损）
      </h3>
      <div class="table-container">
        <table class="w-full">
          <thead>
            <tr>
              <th class="table-header">批次号</th>
              <th class="table-header">原材料</th>
              <th class="table-header">当前库存</th>
              <th class="table-header">过期天数</th>
              <th class="table-header">潜在损失</th>
              <th class="table-header">操作</th>
            </tr>
          </thead>
          <tbody>
            {#each data.expiredBatches as batch}
              <tr class="bg-red-50">
                <td class="table-cell font-mono text-sm font-medium">{batch.batchNumber}</td>
                <td class="table-cell">{batch.material.name}</td>
                <td class="table-cell">{batch.currentQuantity.toFixed(2)}</td>
                <td class="table-cell text-red-600 font-medium">{Math.abs(getDaysUntilExpiry(batch.expiryDate))} 天</td>
                <td class="table-cell text-red-600">{formatCurrency(batch.currentQuantity * batch.unitCost)}</td>
                <td class="table-cell">
                  <button class="text-sm text-red-600 hover:text-red-800 font-medium">报损处理</button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  {#if data.replenishmentSuggestions.length > 0}
    <div class="card border-2 border-green-200">
      <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
        <span class="text-green-500">📋</span>
        智能补货建议
      </h3>
      <div class="table-container">
        <table class="w-full">
          <thead>
            <tr>
              <th class="table-header">原材料</th>
              <th class="table-header">分类</th>
              <th class="table-header">当前库存</th>
              <th class="table-header">安全库存</th>
              <th class="table-header">日均用量</th>
              <th class="table-header">建议补货量</th>
              <th class="table-header">预计费用</th>
            </tr>
          </thead>
          <tbody>
            {#each data.replenishmentSuggestions as suggestion}
              <tr class="bg-green-50">
                <td class="table-cell font-medium">{suggestion.material.name}</td>
                <td class="table-cell">{CategoryLabels[asMaterialCategory(suggestion.material.category)]}</td>
                <td class="table-cell text-red-600">{suggestion.currentStock.toFixed(2)}</td>
                <td class="table-cell">{suggestion.minStock}</td>
                <td class="table-cell">{suggestion.dailyUsage.toFixed(3)}</td>
                <td class="table-cell text-green-600 font-medium">{suggestion.suggestedQty}</td>
                <td class="table-cell">{formatCurrency(suggestion.suggestedQty * suggestion.material.costPrice)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  {#if data.warningBatches.length === 0 && data.expiredBatches.length === 0 && data.replenishmentSuggestions.length === 0}
    <div class="card text-center py-12">
      <div class="text-5xl mb-4">✅</div>
      <h3 class="text-xl font-semibold text-gray-800 mb-2">库存状态良好</h3>
      <p class="text-gray-500">当前没有需要处理的预警批次或补货建议</p>
    </div>
  {/if}
</div>
