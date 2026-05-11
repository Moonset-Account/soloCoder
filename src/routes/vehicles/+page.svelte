<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { showToast } from '$lib/stores';
  import { VEHICLE_STATUSES } from '$lib/constants';
  import { formatCurrency, formatDate } from '$lib/utils';
  import Loading from '$lib/components/Loading.svelte';
  import Modal from '$lib/components/Modal.svelte';

  let loading = true;
  let vehicles: any[] = [];
  let total = 0;
  let page = 1;
  let pageSize = 10;

  let searchKeyword = '';
  let filterStatus = '';

  let showAddModal = false;
  let newVehicle = {
    plateNumber: '',
    vin: '',
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    mileage: 0,
    color: '',
    ownerName: '',
    ownerPhone: ''
  };
  let submitting = false;

  async function loadVehicles() {
    loading = true;
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize)
      });
      if (searchKeyword) params.append('search', searchKeyword);
      if (filterStatus) params.append('status', filterStatus);

      const res = await fetch(`/api/vehicles?${params}`);
      const data = await res.json();

      if (data.success) {
        vehicles = data.data.items || [];
        total = data.data.total || 0;
      } else {
        showToast('error', data.error || '加载失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    } finally {
      loading = false;
    }
  }

  async function handleSearch() {
    page = 1;
    await loadVehicles();
  }

  async function handleAddVehicle() {
    if (!newVehicle.plateNumber || !newVehicle.brand || !newVehicle.model) {
      showToast('error', '请填写必填字段');
      return;
    }

    submitting = true;
    try {
      const res = await fetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newVehicle)
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '添加成功');
        showAddModal = false;
        newVehicle = {
          plateNumber: '',
          vin: '',
          brand: '',
          model: '',
          year: new Date().getFullYear(),
          mileage: 0,
          color: '',
          ownerName: '',
          ownerPhone: ''
        };
        await loadVehicles();
      } else {
        showToast('error', data.error || '添加失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    } finally {
      submitting = false;
    }
  }

  onMount(loadVehicles);
</script>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">车辆管理</h1>
      <p class="text-gray-500 mt-1">共 {total} 辆车</p>
    </div>
    <button class="btn btn-primary" on:click={() => showAddModal = true}>
      <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
      </svg>
      添加车辆
    </button>
  </div>

  <!-- 搜索筛选 -->
  <div class="card p-4">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">关键词搜索</label>
        <input
          type="text"
          bind:value={searchKeyword}
          class="input"
          placeholder="车牌号、VIN、车型..."
          on:keydown={(e) => e.key === 'Enter' && handleSearch()}
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">状态筛选</label>
        <select bind:value={filterStatus} class="select" on:change={handleSearch}>
          <option value="">全部状态</option>
          {#each Object.entries(VEHICLE_STATUSES) as [key, value]}
            <option value={key}>{value.label}</option>
          {/each}
        </select>
      </div>
      <div class="flex items-end">
        <button class="btn btn-primary w-full md:w-auto" on:click={handleSearch}>
          搜索
        </button>
      </div>
    </div>
  </div>

  <!-- 车辆列表 -->
  <div class="card">
    {#if loading}
      <div class="card-body">
        <Loading />
      </div>
    {:else if vehicles.length === 0}
      <div class="card-body">
        <div class="empty-state">
          <div class="empty-state-icon">🚗</div>
          <div class="empty-state-title">暂无车辆</div>
          <div class="empty-state-description">点击上方"添加车辆"开始</div>
        </div>
      </div>
    {:else}
      <div class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th>车牌号</th>
              <th>车型</th>
              <th>年份/里程</th>
              <th>估价</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {#each vehicles as vehicle}
              <tr class="cursor-pointer hover:bg-blue-50" on:click={() => goto(`/vehicles/${vehicle.id}`)}>
                <td class="font-medium">{vehicle.plateNumber}</td>
                <td>{vehicle.brand} {vehicle.model}</td>
                <td>{vehicle.year}年 / {vehicle.mileage?.toLocaleString()}km</td>
                <td>
                  {#if vehicle.currentValuation}
                    <span class="font-semibold">{formatCurrency(vehicle.currentValuation.estimatedPrice)}</span>
                  {:else}
                    <span class="text-gray-400">未估价</span>
                  {/if}
                </td>
                <td>
                  <span class="badge {VEHICLE_STATUSES[vehicle.status]?.bgColor || 'bg-gray-100'} {VEHICLE_STATUSES[vehicle.status]?.color || 'text-gray-600'}">
                    {VEHICLE_STATUSES[vehicle.status]?.label || vehicle.status}
                  </span>
                </td>
                <td>{formatDate(vehicle.createdAt)}</td>
                <td>
                  <button class="btn btn-ghost text-blue-600 p-1" on:click|stopPropagation={() => goto(`/vehicles/${vehicle.id}`)}>
                    查看
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- 分页 -->
      {#if total > pageSize}
        <div class="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <span class="text-sm text-gray-500">
            第 {page} 页，共 {Math.ceil(total / pageSize)} 页
          </span>
          <div class="flex gap-2">
            <button
              class="btn btn-secondary"
              disabled={page <= 1}
              on:click={() => { page--; loadVehicles(); }}
            >
              上一页
            </button>
            <button
              class="btn btn-secondary"
              disabled={page * pageSize >= total}
              on:click={() => { page++; loadVehicles(); }}
            >
              下一页
            </button>
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>

<!-- 添加车辆模态框 -->
<Modal show={showAddModal} title="添加车辆" size="lg" on:close={() => showAddModal = false}>
  <div slot="body" class="modal-body">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">车牌号 <span class="text-red-500">*</span></label>
        <input type="text" bind:value={newVehicle.plateNumber} class="input" placeholder="如：粤A12345" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">车架号 (VIN)</label>
        <input type="text" bind:value={newVehicle.vin} class="input" placeholder="17位车架号" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">品牌 <span class="text-red-500">*</span></label>
        <input type="text" bind:value={newVehicle.brand} class="input" placeholder="如：丰田" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">型号 <span class="text-red-500">*</span></label>
        <input type="text" bind:value={newVehicle.model} class="input" placeholder="如：凯美瑞" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">年份</label>
        <input type="number" bind:value={newVehicle.year} class="input" min="1990" max={new Date().getFullYear() + 1} />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">里程 (km)</label>
        <input type="number" bind:value={newVehicle.mileage} class="input" min="0" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">颜色</label>
        <input type="text" bind:value={newVehicle.color} class="input" placeholder="如：黑色" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">车主姓名</label>
        <input type="text" bind:value={newVehicle.ownerName} class="input" />
      </div>
      <div class="md:col-span-2">
        <label class="block text-sm font-medium text-gray-700 mb-1">车主电话</label>
        <input type="text" bind:value={newVehicle.ownerPhone} class="input" placeholder="联系电话" />
      </div>
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showAddModal = false} disabled={submitting}>取消</button>
    <button class="btn btn-primary" on:click={handleAddVehicle} disabled={submitting}>
      {#if submitting}提交中...{:else}添加{/if}
    </button>
  </div>
</Modal>
