<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { showToast, currentUser, isAdmin, isReviewer } from '$lib/stores';
  import { VEHICLE_STATUSES, VALUATION_STATUSES, INSPECTION_RESULTS, REPAIR_STATUSES, DEFAULT_INSPECTION_TEMPLATES } from '$lib/constants';
  import { formatCurrency, formatDate, formatDateTime } from '$lib/utils';
  import Loading from '$lib/components/Loading.svelte';
  import Modal from '$lib/components/Modal.svelte';

  let loading = true;
  let vehicle: any = null;

  let activeTab = 'overview';

  // 检测相关
  let showInspectionModal = false;
  let inspectionItems: any[] = [];

  // 估价相关
  let showValuationModal = false;
  let newValuation = {
    estimatedPrice: 0,
    minPrice: 0,
    maxPrice: 0,
    basis: '',
    notes: ''
  };

  // 审核相关
  let showReviewModal = false;
  let reviewAction = 'APPROVE';
  let reviewComments = '';

  // 议价相关
  let showNegotiationModal = false;
  let newNegotiation = {
    round: 1,
    customerOffer: 0,
    ourCounter: 0,
    agreedPrice: 0,
    notes: ''
  };

  // 维修相关
  let showRepairModal = false;
  let newRepair = {
    itemName: '',
    estimatedCost: 0,
    actualCost: 0,
    status: 'PENDING'
  };

  // 标记异常
  let showExceptionModal = false;
  let exceptionReason = '';

  async function loadVehicle() {
    loading = true;
    try {
      const id = $page.params.id;
      const res = await fetch(`/api/vehicles/${id}`);
      const data = await res.json();

      if (data.success) {
        vehicle = data.data;
        if (vehicle.inspections && vehicle.inspections.length > 0) {
          inspectionItems = JSON.parse(vehicle.inspections[0].itemsJson || '[]');
        } else {
          inspectionItems = DEFAULT_INSPECTION_TEMPLATES.map(t => ({
            category: t.category,
            name: t.name,
            result: 'NORMAL',
            notes: '',
            severity: t.severity
          }));
        }
      } else {
        showToast('error', data.error || '加载失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    } finally {
      loading = false;
    }
  }

  async function handleSaveInspection() {
    try {
      const res = await fetch('/api/inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          items: inspectionItems
        })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '检测记录已保存');
        showInspectionModal = false;
        await loadVehicle();
      } else {
        showToast('error', data.error || '保存失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  async function handleCreateValuation() {
    if (!newValuation.estimatedPrice) {
      showToast('error', '请填写估价金额');
      return;
    }

    try {
      const res = await fetch('/api/valuations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          ...newValuation
        })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '估价已创建');
        showValuationModal = false;
        newValuation = { estimatedPrice: 0, minPrice: 0, maxPrice: 0, basis: '', notes: '' };
        await loadVehicle();
      } else {
        showToast('error', data.error || '创建失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  async function handleReviewValuation() {
    if (!vehicle.currentValuation) return;

    try {
      const res = await fetch(`/api/valuations/${vehicle.currentValuation.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: reviewAction,
          comments: reviewComments
        })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', reviewAction === 'APPROVE' ? '审核通过' : '已驳回');
        showReviewModal = false;
        reviewComments = '';
        await loadVehicle();
      } else {
        showToast('error', data.error || '操作失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  async function handleCreateNegotiation() {
    try {
      const res = await fetch('/api/negotiations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          ...newNegotiation
        })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '议价记录已创建');
        showNegotiationModal = false;
        newNegotiation = { round: 1, customerOffer: 0, ourCounter: 0, agreedPrice: 0, notes: '' };
        await loadVehicle();
      } else {
        showToast('error', data.error || '创建失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  async function handleCreateRepair() {
    if (!newRepair.itemName) {
      showToast('error', '请填写维修项目');
      return;
    }

    try {
      const res = await fetch('/api/repairs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          ...newRepair
        })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '维修项目已创建');
        showRepairModal = false;
        newRepair = { itemName: '', estimatedCost: 0, actualCost: 0, status: 'PENDING' };
        await loadVehicle();
      } else {
        showToast('error', data.error || '创建失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  async function handleUpdateRepairStatus(repair: any, status: string) {
    try {
      const res = await fetch(`/api/repairs/${repair.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, actualCost: repair.actualCost })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '状态已更新');
        await loadVehicle();
      } else {
        showToast('error', data.error || '更新失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  async function handleMarkException() {
    if (!exceptionReason) {
      showToast('error', '请填写异常原因');
      return;
    }

    try {
      const res = await fetch(`/api/vehicles/${vehicle.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'EXCEPTION',
          exceptionReason
        })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '已标记为异常单');
        showExceptionModal = false;
        exceptionReason = '';
        await loadVehicle();
      } else {
        showToast('error', data.error || '操作失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  onMount(loadVehicle);
</script>

{#if loading}
  <Loading />
{:else if vehicle}
  <div class="space-y-6">
    <!-- 面包屑和头部 -->
    <div>
      <button class="btn btn-ghost mb-2" on:click={() => goto('/vehicles')}>
        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
        返回列表
      </button>
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-3">
            {vehicle.plateNumber}
            <span class="badge {VEHICLE_STATUSES[vehicle.status]?.bgColor || 'bg-gray-100'} {VEHICLE_STATUSES[vehicle.status]?.color || 'text-gray-600'}">
              {VEHICLE_STATUSES[vehicle.status]?.label || vehicle.status}
            </span>
          </h1>
          <p class="text-gray-500 mt-1">{vehicle.brand} {vehicle.model} · {vehicle.year}年 · {vehicle.mileage?.toLocaleString()}km</p>
        </div>
        <div class="flex gap-2">
          {#if vehicle.status === 'EXCEPTION'}
            <span class="text-red-600 text-sm">异常原因：{vehicle.exceptionReason}</span>
          {/if}
          <button class="btn btn-warning" on:click={() => showExceptionModal = true}>
            标记异常
          </button>
        </div>
      </div>
    </div>

    <!-- Tab 导航 -->
    <div class="border-b border-gray-200">
      <nav class="flex gap-1 overflow-x-auto">
        {#each [
          { id: 'overview', label: '概览' },
          { id: 'inspection', label: '检测记录' },
          { id: 'valuation', label: '估价历史' },
          { id: 'negotiation', label: '议价过程' },
          { id: 'repair', label: '维修进度' }
        ] as { id: string; label: string }[] as const}
          <button
            class="px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap {activeTab === tab.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}"
            on:click={() => activeTab = tab.id}
          >
            {tab.label}
          </button>
        {/each}
      </nav>
    </div>

    <!-- 概览 -->
    {#if activeTab === 'overview'}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- 基本信息 -->
        <div class="card col-span-2">
          <div class="card-header">
            <h2 class="text-lg font-semibold text-gray-900">车辆信息</h2>
          </div>
          <div class="card-body">
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <div class="text-sm text-gray-500">车牌号</div>
                <div class="font-medium">{vehicle.plateNumber}</div>
              </div>
              <div>
                <div class="text-sm text-gray-500">车架号</div>
                <div class="font-medium">{vehicle.vin || '-'}</div>
              </div>
              <div>
                <div class="text-sm text-gray-500">品牌/型号</div>
                <div class="font-medium">{vehicle.brand} {vehicle.model}</div>
              </div>
              <div>
                <div class="text-sm text-gray-500">年份/里程</div>
                <div class="font-medium">{vehicle.year}年 / {vehicle.mileage?.toLocaleString()}km</div>
              </div>
              <div>
                <div class="text-sm text-gray-500">颜色</div>
                <div class="font-medium">{vehicle.color || '-'}</div>
              </div>
              <div>
                <div class="text-sm text-gray-500">车主</div>
                <div class="font-medium">{vehicle.ownerName || '-'}</div>
              </div>
              <div>
                <div class="text-sm text-gray-500">车主电话</div>
                <div class="font-medium">{vehicle.ownerPhone || '-'}</div>
              </div>
              <div>
                <div class="text-sm text-gray-500">创建时间</div>
                <div class="font-medium">{formatDateTime(vehicle.createdAt)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="card">
          <div class="card-header">
            <h2 class="text-lg font-semibold text-gray-900">快速操作</h2>
          </div>
          <div class="card-body space-y-3">
            <button class="btn btn-primary w-full" on:click={() => showInspectionModal = true}>
              录入检测项
            </button>
            <button class="btn btn-primary w-full" on:click={() => {
              if (vehicle.valuations?.length > 0) {
                newNegotiation.round = (vehicle.negotiations?.length || 0) + 1;
              }
              showValuationModal = true;
            }}>
              创建估价
            </button>
            {#if vehicle.currentValuation && vehicle.currentValuation.status === 'PENDING_REVIEW' && ($isAdmin || $isReviewer)}
              <button class="btn btn-success w-full" on:click={() => showReviewModal = true}>
                审核估价
              </button>
            {/if}
            <button class="btn btn-secondary w-full" on:click={() => {
              newNegotiation.round = (vehicle.negotiations?.length || 0) + 1;
              showNegotiationModal = true;
            }}>
              记录议价
            </button>
            <button class="btn btn-secondary w-full" on:click={() => showRepairModal = true}>
              添加维修
            </button>
          </div>
        </div>
      </div>

      <!-- 财务概览 -->
      {#if vehicle.currentValuation || vehicle.purchasePrice || vehicle.salePrice}
        <div class="card">
          <div class="card-header">
            <h2 class="text-lg font-semibold text-gray-900">财务概览</h2>
          </div>
          <div class="card-body">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div class="p-4 bg-gray-50 rounded-lg">
                <div class="text-sm text-gray-500">当前估价</div>
                <div class="text-xl font-semibold text-gray-900">
                  {vehicle.currentValuation ? formatCurrency(vehicle.currentValuation.estimatedPrice) : '-'}
                </div>
              </div>
              <div class="p-4 bg-blue-50 rounded-lg">
                <div class="text-sm text-gray-500">收购价格</div>
                <div class="text-xl font-semibold text-blue-600">
                  {vehicle.purchasePrice ? formatCurrency(vehicle.purchasePrice) : '-'}
                </div>
              </div>
              <div class="p-4 bg-amber-50 rounded-lg">
                <div class="text-sm text-gray-500">维修成本</div>
                <div class="text-xl font-semibold text-amber-600">
                  {formatCurrency(vehicle.totalRepairCost || 0)}
                </div>
              </div>
              <div class="p-4 bg-green-50 rounded-lg">
                <div class="text-sm text-gray-500">销售价格</div>
                <div class="text-xl font-semibold text-green-600">
                  {vehicle.salePrice ? formatCurrency(vehicle.salePrice) : '-'}
                </div>
              </div>
            </div>
          </div>
        </div>
      {/if}
    {/if}

    <!-- 检测记录 -->
    {#if activeTab === 'inspection'}
      <div class="card">
        <div class="card-header flex justify-between items-center">
          <h2 class="text-lg font-semibold text-gray-900">检测记录</h2>
          <button class="btn btn-primary" on:click={() => showInspectionModal = true}>
            编辑检测
          </button>
        </div>
        <div class="card-body">
          {#if inspectionItems.length > 0}
            {#each ['外观', '内饰', '发动机', '底盘', '轮胎', '电器', '手续'] as category}
              {@const categoryItems = inspectionItems.filter(i => i.category === category)}
              {#if categoryItems.length > 0}
                <div class="mb-6 last:mb-0">
                  <h3 class="text-md font-semibold text-gray-700 mb-3">{category}</h3>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {#each categoryItems as item}
                      <div class="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div class="flex items-center justify-between">
                          <span class="font-medium">{item.name}</span>
                          <span class="badge {INSPECTION_RESULTS[item.result as keyof typeof INSPECTION_RESULTS]?.bgColor || 'bg-gray-100'}">
                            {INSPECTION_RESULTS[item.result as keyof typeof INSPECTION_RESULTS]?.label || item.result}
                          </span>
                        </div>
                        {#if item.notes}
                          <div class="text-sm text-gray-500 mt-1">{item.notes}</div>
                        {/if}
                      </div>
                    {/each}
                  </div>
                </div>
              {/if}
            {/each}
          {:else}
            <div class="empty-state">
              <div class="empty-state-icon">🔍</div>
              <div class="empty-state-title">暂无检测记录</div>
              <button class="btn btn-primary mt-4" on:click={() => showInspectionModal = true}>
                开始检测
              </button>
            </div>
          {/if}
        </div>
      </div>
    {/if}

    <!-- 估价历史 -->
    {#if activeTab === 'valuation'}
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-lg font-semibold text-gray-900">估价历史（版本留痕）</h2>
          <button class="btn btn-primary" on:click={() => showValuationModal = true}>
            创建新估价
          </button>
        </div>

        {#if vehicle.valuations?.length > 0}
          {#each vehicle.valuations as valuation}
            <div class="card border-l-4 {valuation.isCurrent ? 'border-l-blue-500' : 'border-l-gray-300'}">
              <div class="card-header flex justify-between items-center">
                <div class="flex items-center gap-3">
                  <span class="text-lg font-semibold">{formatCurrency(valuation.estimatedPrice)}</span>
                  {#if valuation.isCurrent}
                    <span class="badge bg-blue-100 text-blue-700">当前版本</span>
                  {/if}
                  <span class="badge {VALUATION_STATUSES[valuation.status as keyof typeof VALUATION_STATUSES]?.bgColor || 'bg-gray-100'}">
                    {VALUATION_STATUSES[valuation.status as keyof typeof VALUATION_STATUSES]?.label || valuation.status}
                  </span>
                </div>
                <div class="text-sm text-gray-500">
                  {formatDateTime(valuation.createdAt)} · v{valuation.version}
                </div>
              </div>
              <div class="card-body">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <div class="text-sm text-gray-500">价格范围</div>
                    <div class="font-medium">
                      {formatCurrency(valuation.minPrice)} ~ {formatCurrency(valuation.maxPrice)}
                    </div>
                  </div>
                  <div>
                    <div class="text-sm text-gray-500">估价人</div>
                    <div class="font-medium">{valuation.createdBy?.name || '-'}</div>
                  </div>
                  {#if valuation.reviewedBy}
                    <div>
                      <div class="text-sm text-gray-500">审核人</div>
                      <div class="font-medium">{valuation.reviewedBy?.name || '-'}</div>
                    </div>
                  {/if}
                </div>
                {#if valuation.basis}
                  <div>
                    <div class="text-sm text-gray-500 mb-1">估价依据</div>
                    <div class="p-3 bg-gray-50 rounded-lg text-sm">{valuation.basis}</div>
                  </div>
                {/if}
                {#if valuation.reviewComments}
                  <div class="mt-3">
                    <div class="text-sm text-gray-500 mb-1">审核意见</div>
                    <div class="p-3 bg-blue-50 rounded-lg text-sm">{valuation.reviewComments}</div>
                  </div>
                {/if}
                {#if valuation.notes}
                  <div class="mt-3">
                    <div class="text-sm text-gray-500 mb-1">备注</div>
                    <div class="text-sm">{valuation.notes}</div>
                  </div>
                {/if}
              </div>
            </div>
          {/each}
        {:else}
          <div class="card">
            <div class="card-body">
              <div class="empty-state">
                <div class="empty-state-icon">💰</div>
                <div class="empty-state-title">暂无估价记录</div>
                <div class="empty-state-description">创建第一个估价开始业务流程</div>
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}

    <!-- 议价过程 -->
    {#if activeTab === 'negotiation'}
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-lg font-semibold text-gray-900">议价过程</h2>
          <button class="btn btn-primary" on:click={() => {
            newNegotiation.round = (vehicle.negotiations?.length || 0) + 1;
            showNegotiationModal = true;
          }}>
            新增议价
          </button>
        </div>

        {#if vehicle.negotiations?.length > 0}
          <div class="relative">
            <div class="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
            {#each vehicle.negotiations as negotiation}
              <div class="relative pl-10 pb-8 last:pb-0">
                <div class="absolute left-2 w-5 h-5 bg-blue-500 rounded-full border-4 border-white"></div>
                <div class="card">
                  <div class="card-header flex justify-between items-center">
                    <div class="flex items-center gap-3">
                      <span class="badge bg-blue-100 text-blue-700">第 {negotiation.round} 轮</span>
                      {#if negotiation.agreedPrice > 0}
                        <span class="badge bg-green-100 text-green-700">达成一致</span>
                      {/if}
                    </div>
                    <div class="text-sm text-gray-500">{formatDateTime(negotiation.createdAt)}</div>
                  </div>
                  <div class="card-body">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div class="text-sm text-gray-500">客户出价</div>
                        <div class="font-semibold text-red-600">{formatCurrency(negotiation.customerOffer)}</div>
                      </div>
                      <div>
                        <div class="text-sm text-gray-500">我方还价</div>
                        <div class="font-semibold text-blue-600">{formatCurrency(negotiation.ourCounter)}</div>
                      </div>
                      {#if negotiation.agreedPrice > 0}
                        <div>
                          <div class="text-sm text-gray-500">成交价格</div>
                          <div class="font-semibold text-green-600">{formatCurrency(negotiation.agreedPrice)}</div>
                        </div>
                      {/if}
                    </div>
                    {#if negotiation.notes}
                      <div class="mt-3 pt-3 border-t border-gray-200">
                        <div class="text-sm text-gray-500 mb-1">谈判记录</div>
                        <div class="text-sm">{negotiation.notes}</div>
                      </div>
                    {/if}
                  </div>
                </div>
              </div>
            {/each}
          </div>
        {:else}
          <div class="card">
            <div class="card-body">
              <div class="empty-state">
                <div class="empty-state-icon">💬</div>
                <div class="empty-state-title">暂无议价记录</div>
                <div class="empty-state-description">记录与车主的谈判过程</div>
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}

    <!-- 维修进度 -->
    {#if activeTab === 'repair'}
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-lg font-semibold text-gray-900">维修进度追踪</h2>
          <button class="btn btn-primary" on:click={() => showRepairModal = true}>
            添加维修项目
          </button>
        </div>

        {#if vehicle.repairs?.length > 0}
          <div class="card">
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th>维修项目</th>
                    <th>预估费用</th>
                    <th>实际费用</th>
                    <th>状态</th>
                    <th>创建时间</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {#each vehicle.repairs as repair}
                    <tr>
                      <td class="font-medium">{repair.itemName}</td>
                      <td>{formatCurrency(repair.estimatedCost)}</td>
                      <td>
                        {#if repair.status === 'COMPLETED'}
                          {formatCurrency(repair.actualCost)}
                        {:else}
                          <input
                            type="number"
                            bind:value={repair.actualCost}
                            class="input input-sm w-32"
                            placeholder="实际费用"
                          />
                        {/if}
                      </td>
                      <td>
                        <span class="badge {REPAIR_STATUSES[repair.status as keyof typeof REPAIR_STATUSES]?.bgColor || 'bg-gray-100'}">
                          {REPAIR_STATUSES[repair.status as keyof typeof REPAIR_STATUSES]?.label || repair.status}
                        </span>
                      </td>
                      <td>{formatDate(repair.createdAt)}</td>
                      <td>
                        {#if repair.status === 'PENDING'}
                          <button class="btn btn-sm btn-success" on:click={() => handleUpdateRepairStatus(repair, 'IN_PROGRESS')}>
                            开始维修
                          </button>
                        {:else if repair.status === 'IN_PROGRESS'}
                          <button class="btn btn-sm btn-success" on:click={() => handleUpdateRepairStatus(repair, 'COMPLETED')}>
                            完成
                          </button>
                        {/if}
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>

          <!-- 维修统计 -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="stat-card">
              <div class="text-sm text-gray-500">维修项目数</div>
              <div class="text-2xl font-bold">{vehicle.repairs.length}</div>
            </div>
            <div class="stat-card">
              <div class="text-sm text-gray-500">预估总成本</div>
              <div class="text-2xl font-bold text-blue-600">
                {formatCurrency(vehicle.repairs.reduce((sum: number, r: any) => sum + (r.estimatedCost || 0), 0))}
              </div>
            </div>
            <div class="stat-card">
              <div class="text-sm text-gray-500">实际总成本</div>
              <div class="text-2xl font-bold text-amber-600">
                {formatCurrency(vehicle.repairs.reduce((sum: number, r: any) => sum + (r.actualCost || 0), 0))}
              </div>
            </div>
          </div>
        {:else}
          <div class="card">
            <div class="card-body">
              <div class="empty-state">
                <div class="empty-state-icon">🔧</div>
                <div class="empty-state-title">暂无维修项目</div>
                <div class="empty-state-description">添加需要整备的项目</div>
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<!-- 检测模态框 -->
<Modal show={showInspectionModal} title="检测项录入" size="xl" on:close={() => showInspectionModal = false}>
  <div slot="body" class="modal-body">
    <div class="space-y-6">
      {#each ['外观', '内饰', '发动机', '底盘', '轮胎', '电器', '手续'] as category}
        <div>
          <h3 class="text-md font-semibold text-gray-700 mb-3">{category}</h3>
          <div class="space-y-3">
            {#each inspectionItems.filter(i => i.category === category) as item, idx}
              {@const itemIdx = inspectionItems.findIndex(i => i === item)}
              <div class="p-3 bg-gray-50 rounded-lg">
                <div class="flex items-center gap-4">
                  <div class="flex-1 font-medium">{item.name}</div>
                  <select
                    bind:value={inspectionItems[itemIdx].result}
                    class="select"
                  >
                    {#each Object.entries(INSPECTION_RESULTS) as [key, value]}
                      <option value={key}>{value.label}</option>
                    {/each}
                  </select>
                </div>
                <input
                  type="text"
                  bind:value={inspectionItems[itemIdx].notes}
                  class="input mt-2"
                  placeholder="备注说明（可选）"
                />
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showInspectionModal = false}>取消</button>
    <button class="btn btn-primary" on:click={handleSaveInspection}>保存</button>
  </div>
</Modal>

<!-- 估价模态框 -->
<Modal show={showValuationModal} title="创建估价" on:close={() => showValuationModal = false}>
  <div slot="body" class="modal-body">
    <div class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">估定价格 <span class="text-red-500">*</span></label>
        <input type="number" bind:value={newValuation.estimatedPrice} class="input" placeholder="建议收购价格" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">最低价格</label>
          <input type="number" bind:value={newValuation.minPrice} class="input" placeholder="可接受最低价格" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">最高价格</label>
          <input type="number" bind:value={newValuation.maxPrice} class="input" placeholder="可接受最高价格" />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">估价依据</label>
        <textarea
          bind:value={newValuation.basis}
          class="input"
          rows="3"
          placeholder="详细说明估价的依据，如：车况良好、市场行情、类似车型成交价等"
        ></textarea>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">备注</label>
        <textarea
          bind:value={newValuation.notes}
          class="input"
          rows="2"
          placeholder="其他需要说明的事项"
        ></textarea>
      </div>
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showValuationModal = false}>取消</button>
    <button class="btn btn-primary" on:click={handleCreateValuation}>创建</button>
  </div>
</Modal>

<!-- 审核模态框 -->
<Modal show={showReviewModal} title="审核估价" on:close={() => showReviewModal = false}>
  <div slot="body" class="modal-body">
    <div class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">审核结果</label>
        <select bind:value={reviewAction} class="select">
          <option value="APPROVE">通过</option>
          <option value="REJECT">驳回</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">审核意见</label>
        <textarea
          bind:value={reviewComments}
          class="input"
          rows="3"
          placeholder="请填写审核意见"
        ></textarea>
      </div>
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showReviewModal = false}>取消</button>
    <button class="btn {reviewAction === 'APPROVE' ? 'btn-success' : 'btn-warning'}" on:click={handleReviewValuation}>
      {reviewAction === 'APPROVE' ? '通过' : '驳回'}
    </button>
  </div>
</Modal>

<!-- 议价模态框 -->
<Modal show={showNegotiationModal} title="记录议价" on:close={() => showNegotiationModal = false}>
  <div slot="body" class="modal-body">
    <div class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">第几轮谈判</label>
        <input type="number" bind:value={newNegotiation.round} class="input" min="1" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">客户出价</label>
          <input type="number" bind:value={newNegotiation.customerOffer} class="input" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">我方还价</label>
          <input type="number" bind:value={newNegotiation.ourCounter} class="input" />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">成交价格（如达成一致）</label>
        <input type="number" bind:value={newNegotiation.agreedPrice} class="input" placeholder="未达成则留空" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">谈判记录</label>
        <textarea
          bind:value={newNegotiation.notes}
          class="input"
          rows="3"
          placeholder="详细记录谈判过程中的关键点"
        ></textarea>
      </div>
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showNegotiationModal = false}>取消</button>
    <button class="btn btn-primary" on:click={handleCreateNegotiation}>保存</button>
  </div>
</Modal>

<!-- 维修模态框 -->
<Modal show={showRepairModal} title="添加维修项目" on:close={() => showRepairModal = false}>
  <div slot="body" class="modal-body">
    <div class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">维修项目 <span class="text-red-500">*</span></label>
        <input type="text" bind:value={newRepair.itemName} class="input" placeholder="如：更换机油、喷漆等" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">预估费用</label>
          <input type="number" bind:value={newRepair.estimatedCost} class="input" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">实际费用</label>
          <input type="number" bind:value={newRepair.actualCost} class="input" />
        </div>
      </div>
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showRepairModal = false}>取消</button>
    <button class="btn btn-primary" on:click={handleCreateRepair}>添加</button>
  </div>
</Modal>

<!-- 标记异常模态框 -->
<Modal show={showExceptionModal} title="标记为异常单" on:close={() => showExceptionModal = false}>
  <div slot="body" class="modal-body">
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-1">异常原因 <span class="text-red-500">*</span></label>
      <textarea
        bind:value={exceptionReason}
        class="input"
        rows="3"
        placeholder="请详细描述异常原因，如：调表嫌疑、手续问题等"
      ></textarea>
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showExceptionModal = false}>取消</button>
    <button class="btn btn-warning" on:click={handleMarkException}>确认标记</button>
  </div>
</Modal>
