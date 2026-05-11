<script lang="ts">
  import { onMount } from 'svelte';
  import { showToast } from '$lib/stores';
  import { VEHICLE_STATUSES } from '$lib/constants';
  import { formatCurrency, formatDate } from '$lib/utils';
  import Loading from '$lib/components/Loading.svelte';

  let loading = true;
  let stats: any = null;
  let vehicles: any[] = [];

  let selectedStatus = '';
  let profitFilter = 'all';

  async function loadData() {
    loading = true;
    try {
      const [statsRes, vehiclesRes] = await Promise.all([
        fetch('/api/statistics'),
        fetch('/api/vehicles?limit=100')
      ]);

      const statsData = await statsRes.json();
      const vehiclesData = await vehiclesRes.json();

      if (statsData.success) {
        stats = statsData.data;
      }
      if (vehiclesData.success) {
        vehicles = vehiclesData.data.items || [];
      }
    } catch (error) {
      showToast('error', '加载数据失败');
    } finally {
      loading = false;
    }
  }

  // 过滤车辆 - 表格与统计联动
  $: filteredVehicles = vehicles.filter(v => {
    if (selectedStatus && v.status !== selectedStatus) return false;
    
    const purchasePrice = v.purchasePrice || v.currentValuation?.estimatedPrice || 0;
    const repairCost = v.totalRepairCost || 0;
    const totalCost = purchasePrice + repairCost;
    const salePrice = v.salePrice || 0;
    const profit = salePrice - totalCost;

    if (profitFilter === 'profitable' && !(salePrice > 0 && profit > 0)) return false;
    if (profitFilter === 'loss' && !(salePrice > 0 && profit < 0)) return false;

    return true;
  });

  // 动态统计 - 根据筛选条件实时计算
  $: filteredStats = {
    count: filteredVehicles.length,
    totalPurchase: filteredVehicles.reduce((sum, v) => sum + (v.purchasePrice || v.currentValuation?.estimatedPrice || 0), 0),
    totalRepair: filteredVehicles.reduce((sum, v) => sum + (v.totalRepairCost || 0), 0),
    totalSale: filteredVehicles.reduce((sum, v) => sum + (v.salePrice || 0), 0),
    totalProfit: 0
  };
  $: filteredStats.totalProfit = filteredStats.totalSale - (filteredStats.totalPurchase + filteredStats.totalRepair);

  onMount(loadData);
</script>

{#if loading}
  <Loading />
{:else if stats}
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">成本利润分析</h1>
      <p class="text-gray-500 mt-1">查看业务数据和财务分析</p>
    </div>

    <!-- 总体统计 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="stat-card">
        <div class="text-sm text-gray-500">总收购成本</div>
        <div class="text-2xl font-bold text-blue-600">
          {formatCurrency(stats.profitSummary.totalPurchasePrice || 0)}
        </div>
      </div>
      <div class="stat-card">
        <div class="text-sm text-gray-500">总维修成本</div>
        <div class="text-2xl font-bold text-amber-600">
          {formatCurrency(stats.profitSummary.totalRepairCost || 0)}
        </div>
      </div>
      <div class="stat-card">
        <div class="text-sm text-gray-500">总销售金额</div>
        <div class="text-2xl font-bold text-green-600">
          {formatCurrency(stats.profitSummary.totalSalePrice || 0)}
        </div>
      </div>
      <div class="stat-card">
        <div class="text-sm text-gray-500">总利润</div>
        <div class="text-2xl font-bold {stats.profitSummary.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}">
          {formatCurrency(stats.profitSummary.totalProfit || 0)}
        </div>
        <div class="text-sm text-gray-500 mt-1">
          毛利率: {stats.profitSummary.grossMargin?.toFixed(2) || 0}%
        </div>
      </div>
    </div>

    <!-- 状态分布 -->
    <div class="card">
      <div class="card-header">
        <h2 class="text-lg font-semibold text-gray-900">车辆状态分布</h2>
      </div>
      <div class="card-body">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          {#each Object.entries(VEHICLE_STATUSES) as [key, value]}
            {#if stats.vehicleStats[key] > 0}
              <button
                class="p-4 rounded-lg border-2 transition-all text-left {selectedStatus === key ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}"
                on:click={() => selectedStatus = selectedStatus === key ? '' : key}
              >
                <div class="text-2xl font-bold {value.color}">{stats.vehicleStats[key]}</div>
                <div class="text-sm text-gray-500">{value.label}</div>
              </button>
            {/if}
          {/each}
        </div>
      </div>
    </div>

    <!-- 筛选器 - 表格与统计联动 -->
    <div class="card p-4">
      <div class="flex flex-wrap items-center gap-4">
        <span class="text-sm font-medium text-gray-700">利润筛选：</span>
        <div class="flex gap-2">
          {#each [
            { value: 'all', label: '全部' },
            { value: 'profitable', label: '盈利单' },
            { value: 'loss', label: '亏损单' }
          ] as const}
            <button
              class="btn {profitFilter === option.value ? 'btn-primary' : 'btn-ghost'}"
              on:click={() => profitFilter = option.value}
            >
              {option.label}
            </button>
          {/each}
        </div>
        {#if selectedStatus}
          <button class="btn btn-ghost text-amber-600" on:click={() => selectedStatus = ''}>
            清除状态筛选
          </button>
        {/if}
      </div>
    </div>

    <!-- 动态统计卡片 - 实时联动 -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="stat-card bg-blue-50 border-blue-200">
        <div class="text-sm text-blue-700">筛选后车辆数</div>
        <div class="text-2xl font-bold text-blue-800">{filteredStats.count}</div>
      </div>
      <div class="stat-card bg-gray-50">
        <div class="text-sm text-gray-700">筛选后总成本</div>
        <div class="text-2xl font-bold text-gray-800">{formatCurrency(filteredStats.totalPurchase + filteredStats.totalRepair)}</div>
      </div>
      <div class="stat-card bg-green-50 border-green-200">
        <div class="text-sm text-green-700">筛选后销售额</div>
        <div class="text-2xl font-bold text-green-800">{formatCurrency(filteredStats.totalSale)}</div>
      </div>
      <div class="stat-card {filteredStats.totalProfit >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}">
        <div class="text-sm {filteredStats.totalProfit >= 0 ? 'text-green-700' : 'text-red-700'}">筛选后利润</div>
        <div class="text-2xl font-bold {filteredStats.totalProfit >= 0 ? 'text-green-800' : 'text-red-800'}">
          {formatCurrency(filteredStats.totalProfit)}
        </div>
      </div>
    </div>

    <!-- 车辆明细表 -->
    <div class="card">
      <div class="card-header">
        <h2 class="text-lg font-semibold text-gray-900">车辆明细（点击状态卡片筛选）</h2>
      </div>
      <div class="card-body p-0">
        {#if filteredVehicles.length === 0}
          <div class="p-8 text-center text-gray-500">
            没有符合条件的车辆
          </div>
        {:else}
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>车牌号</th>
                  <th>车型</th>
                  <th>状态</th>
                  <th>收购价</th>
                  <th>维修成本</th>
                  <th>销售价</th>
                  <th>利润</th>
                  <th>利润率</th>
                </tr>
              </thead>
              <tbody>
                {#each filteredVehicles as v}
                  {@const purchasePrice = v.purchasePrice || v.currentValuation?.estimatedPrice || 0}
                  {@const repairCost = v.totalRepairCost || 0}
                  {@const totalCost = purchasePrice + repairCost}
                  {@const salePrice = v.salePrice || 0}
                  {@const profit = salePrice - totalCost}
                  {@const profitMargin = totalCost > 0 ? (profit / totalCost * 100) : 0}
                  <tr>
                    <td class="font-medium">{v.plateNumber}</td>
                    <td>{v.brand} {v.model}</td>
                    <td>
                      <span class="badge {VEHICLE_STATUSES[v.status]?.bgColor || 'bg-gray-100'}">
                        {VEHICLE_STATUSES[v.status]?.label || v.status}
                      </span>
                    </td>
                    <td>{purchasePrice > 0 ? formatCurrency(purchasePrice) : '-'}</td>
                    <td>{repairCost > 0 ? formatCurrency(repairCost) : '-'}</td>
                    <td>{salePrice > 0 ? formatCurrency(salePrice) : '-'}</td>
                    <td class={profit > 0 ? 'text-green-600 font-semibold' : profit < 0 ? 'text-red-600 font-semibold' : ''}>
                      {salePrice > 0 ? formatCurrency(profit) : '-'}
                    </td>
                    <td>
                      {salePrice > 0 ? (
                        <span class={profitMargin > 0 ? 'text-green-600' : profitMargin < 0 ? 'text-red-600' : ''}>
                          {profitMargin.toFixed(2)}%
                        </span>
                      ) : '-'}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>
    </div>

    <!-- 异常单统计 -->
    {#if stats.vehicleStats.EXCEPTION > 0}
      <div class="card border-2 border-red-200">
        <div class="card-header bg-red-50">
          <h2 class="text-lg font-semibold text-red-700">⚠️ 异常单统计</h2>
        </div>
        <div class="card-body">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div class="text-sm text-gray-500">异常单数量</div>
              <div class="text-2xl font-bold text-red-600">{stats.vehicleStats.EXCEPTION}</div>
            </div>
          </div>
          <div class="mt-4">
            <p class="text-sm text-gray-600">请前往车辆详情查看并处理异常单</p>
          </div>
        </div>
      </div>
    {/if}
  </div>
{/if}
