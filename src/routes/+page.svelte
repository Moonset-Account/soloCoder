<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { showToast } from '$lib/stores';
  import { VEHICLE_STATUSES } from '$lib/constants';
  import { formatCurrency, formatDate } from '$lib/utils';
  import Loading from '$lib/components/Loading.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';

  let loading = true;
  let stats: any = null;
  let recentVehicles: any[] = [];

  onMount(async () => {
    try {
      const [statsRes, vehiclesRes] = await Promise.all([
        fetch('/api/statistics'),
        fetch('/api/vehicles?limit=5')
      ]);

      const statsData = await statsRes.json();
      const vehiclesData = await vehiclesRes.json();

      if (statsData.success) {
        stats = statsData.data;
      }
      if (vehiclesData.success) {
        recentVehicles = vehiclesData.data.items || [];
      }
    } catch (error) {
      showToast('error', '加载数据失败');
    } finally {
      loading = false;
    }
  });
</script>

{#if loading}
  <Loading />
{:else if stats}
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">仪表盘</h1>
      <p class="text-gray-500 mt-1">收车估价系统概览</p>
    </div>

    <!-- 统计卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="stat-card">
        <div class="stat-value">{stats.vehicleStats.total || 0}</div>
        <div class="stat-label">车辆总数</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{stats.vehicleStats.pendingInspection || 0}</div>
        <div class="stat-label">待检测</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{stats.vehicleStats.inPreparation || 0}</div>
        <div class="stat-label">整备中</div>
      </div>
      <div class="stat-card">
        <div class="stat-value text-green-600">{formatCurrency(stats.profitSummary.totalProfit || 0)}</div>
        <div class="stat-label">总利润</div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- 车辆状态分布 -->
      <div class="card col-span-2">
        <div class="card-header">
          <h2 class="text-lg font-semibold text-gray-900">车辆状态分布</h2>
        </div>
        <div class="card-body">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {#each Object.entries(VEHICLE_STATUSES) as [key, value]}
              {#if stats.vehicleStats && stats.vehicleStats[key] > 0}
                <div class="p-3 rounded-lg bg-gray-50 border border-gray-100">
                  <div class="text-2xl font-bold {value.color}">{stats.vehicleStats[key]}</div>
                  <div class="text-sm text-gray-500">{value.label}</div>
                </div>
              {/if}
            {/each}
          </div>
        </div>
      </div>

      <!-- 成本利润概览 -->
      <div class="card">
        <div class="card-header">
          <h2 class="text-lg font-semibold text-gray-900">财务概览</h2>
        </div>
        <div class="card-body space-y-4">
          <div>
            <div class="text-sm text-gray-500">总收购成本</div>
            <div class="text-xl font-semibold text-gray-900">{formatCurrency(stats.profitSummary.totalPurchasePrice || 0)}</div>
          </div>
          <div>
            <div class="text-sm text-gray-500">总维修成本</div>
            <div class="text-xl font-semibold text-gray-900">{formatCurrency(stats.profitSummary.totalRepairCost || 0)}</div>
          </div>
          <div>
            <div class="text-sm text-gray-500">总销售金额</div>
            <div class="text-xl font-semibold text-green-600">{formatCurrency(stats.profitSummary.totalSalePrice || 0)}</div>
          </div>
          <div class="pt-3 border-t border-gray-200">
            <div class="text-sm text-gray-500">毛利率</div>
            <div class="text-xl font-semibold {stats.profitSummary.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}">
              {stats.profitSummary.grossMargin?.toFixed(2) || 0}%
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 最近车辆 -->
    <div class="card">
      <div class="card-header flex justify-between items-center">
        <h2 class="text-lg font-semibold text-gray-900">最近车辆</h2>
        <button class="btn btn-secondary" on:click={() => goto('/vehicles')}>
          查看全部
        </button>
      </div>
      <div class="card-body p-0">
        {#if recentVehicles.length > 0}
          <table class="table">
            <thead>
              <tr>
                <th>车牌号</th>
                <th>车型</th>
                <th>状态</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {#each recentVehicles as vehicle}
                <tr>
                  <td class="font-medium">{vehicle.plateNumber}</td>
                  <td>{vehicle.brand} {vehicle.model}</td>
                  <td>
                    <span class="badge {VEHICLE_STATUSES[vehicle.status]?.bgColor || 'bg-gray-100'} {VEHICLE_STATUSES[vehicle.status]?.color || 'text-gray-600'}">
                      {VEHICLE_STATUSES[vehicle.status]?.label || vehicle.status}
                    </span>
                  </td>
                  <td>{formatDate(vehicle.createdAt)}</td>
                  <td>
                    <button class="btn btn-ghost text-blue-600 p-1" on:click={() => goto(`/vehicles/${vehicle.id}`)}>
                      详情
                    </button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        {:else}
          <EmptyState icon="🚗" title="暂无车辆" description="点击添加新车开始使用" />
        {/if}
      </div>
    </div>
  </div>
{/if}
