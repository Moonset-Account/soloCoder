<script lang="ts">
  import { CategoryLabels, StatusLabels, asMaterialCategory, asBatchStatus } from '$lib/types';
  import { formatDate, formatCurrency, getDaysUntilExpiry } from '$lib/utils/format';
  import type { PageData } from './$types';

  export let data: PageData;
  
  let selectedCategory = '';
  let searchQuery = '';
  let showInboundModal = false;

  $: filteredMaterials = data.materials.filter(m => {
    const matchCategory = !selectedCategory || m.category === selectedCategory;
    const matchSearch = !searchQuery || 
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  function getTotalStock(material: typeof data.materials[0]) {
    return material.batches.reduce((sum, b) => sum + b.currentQuantity, 0);
  }
</script>

<div class="space-y-6">
  <div class="card">
    <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
      <div class="flex flex-col md:flex-row gap-4 flex-1">
        <input
          type="text"
          bind:value={searchQuery}
          placeholder="搜索原材料名称或SKU..."
          class="input-field md:max-w-xs"
        />
        <select bind:value={selectedCategory} class="input-field md:max-w-xs">
          <option value="">全部分类</option>
          <option value="COFFEE_BEAN">咖啡豆</option>
          <option value="DAIRY">乳制品</option>
          <option value="SYRUP">糖浆</option>
          <option value="TEA">茶叶</option>
          <option value="BAKING">烘焙原料</option>
          <option value="PACKAGING">包装材料</option>
        </select>
      </div>
      <button on:click={() => showInboundModal = true} class="btn-primary">
        + 新增入库
      </button>
    </div>
  </div>

  <div class="card">
    <div class="table-container">
      <table class="w-full">
        <thead>
          <tr>
            <th class="table-header">名称</th>
            <th class="table-header">SKU</th>
            <th class="table-header">分类</th>
            <th class="table-header">当前库存</th>
            <th class="table-header">安全库存</th>
            <th class="table-header">批次数量</th>
            <th class="table-header">状态</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredMaterials as material}
            {@const totalStock = getTotalStock(material)}
            {@const isLowStock = totalStock < material.minStock}
            <tr class:bg-red-50={isLowStock}>
              <td class="table-cell font-medium">{material.name}</td>
              <td class="table-cell font-mono text-sm">{material.sku}</td>
              <td class="table-cell">{CategoryLabels[asMaterialCategory(material.category)]}</td>
              <td class="table-cell">
                {totalStock.toFixed(2)} {material.unit}
              </td>
              <td class="table-cell">{material.minStock} {material.unit}</td>
              <td class="table-cell">{material.batches.length}</td>
              <td class="table-cell">
                {#if isLowStock}
                  <span class="badge-expired">库存不足</span>
                {:else}
                  <span class="badge-normal">库存正常</span>
                {/if}
              </td>
            </tr>
            {#each material.batches as batch}
              {@const daysLeft = getDaysUntilExpiry(batch.expiryDate)}
              <tr class="bg-gray-50 text-sm">
                <td colspan="7" class="table-cell pl-12">
                  <div class="flex items-center gap-4 flex-wrap">
                    <span class="font-mono text-gray-500">{batch.batchNumber}</span>
                    <span>库存: {batch.currentQuantity.toFixed(2)} {material.unit}</span>
                    <span>单价: {formatCurrency(batch.unitCost)}</span>
                    <span>有效期: {formatDate(batch.expiryDate)}</span>
                    <span class:text-red-600={daysLeft <= material.warningDays}>
                      剩余 {daysLeft} 天
                    </span>
                    <span class={
                      batch.status === 'NORMAL' ? 'badge-normal' :
                      batch.status === 'WARNING' ? 'badge-warning' :
                      batch.status === 'EXPIRED' ? 'badge-expired' :
                      'badge-used'
                    }>
                      {StatusLabels[asBatchStatus(batch.status)]}
                    </span>
                  </div>
                </td>
              </tr>
            {/each}
          {/each}
        </tbody>
      </table>
    </div>
  </div>

  {#if showInboundModal}
    <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-lg font-semibold">新增入库</h3>
          <button on:click={() => showInboundModal = false} class="text-gray-400 hover:text-gray-600">
            ✕
          </button>
        </div>
        
        <p class="text-gray-500 text-sm">
          完整的入库表单包含：原材料选择、批次号、数量、单价、生产日期、有效期、供应商、备注等字段。
          提交后将自动创建批次记录和库存变更日志。
        </p>

        <div class="mt-6 flex justify-end gap-3">
          <button on:click={() => showInboundModal = false} class="btn-secondary">
            取消
          </button>
          <button class="btn-primary">
            确认入库
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>
