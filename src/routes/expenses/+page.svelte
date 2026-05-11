<script lang="ts">
  import { onMount } from 'svelte';
  import { showToast, isAdmin } from '$lib/stores';
  import { EXPENSE_TYPES, EXPENSE_STATUSES, VEHICLE_STATUSES } from '$lib/constants';
  import { formatCurrency, formatDate } from '$lib/utils';
  import Loading from '$lib/components/Loading.svelte';
  import Modal from '$lib/components/Modal.svelte';

  let loading = true;
  let expenses: any[] = [];
  let total = 0;
  let page = 1;
  let pageSize = 20;

  let filterType = '';
  let filterStatus = '';

  let selectedIds: Set<string> = new Set();

  let showAddModal = false;
  let newExpense = {
    vehicleId: '',
    type: 'OTHER',
    amount: 0,
    description: ''
  };
  let submitting = false;

  let vehicles: any[] = [];

  async function loadExpenses() {
    loading = true;
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize)
      });
      if (filterType) params.append('type', filterType);
      if (filterStatus) params.append('status', filterStatus);

      const res = await fetch(`/api/expenses?${params}`);
      const data = await res.json();

      if (data.success) {
        expenses = data.data.items || [];
        total = data.data.total || 0;
      }
    } catch (error) {
      showToast('error', '网络错误');
    } finally {
      loading = false;
    }
  }

  async function loadVehicles() {
    try {
      const res = await fetch('/api/vehicles?limit=100');
      const data = await res.json();
      if (data.success) {
        vehicles = data.data.items || [];
      }
    } catch (error) {
      console.error('Load vehicles error:', error);
    }
  }

  async function handleFilter() {
    page = 1;
    selectedIds.clear();
    await loadExpenses();
  }

  async function handleAddExpense() {
    if (!newExpense.vehicleId || !newExpense.amount) {
      showToast('error', '请填写必填字段');
      return;
    }

    submitting = true;
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExpense)
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', '添加成功');
        showAddModal = false;
        newExpense = { vehicleId: '', type: 'OTHER', amount: 0, description: '' };
        await loadExpenses();
      } else {
        showToast('error', data.error || '添加失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    } finally {
      submitting = false;
    }
  }

  async function handleBatchApprove() {
    if (selectedIds.size === 0) {
      showToast('warning', '请先选择要核销的费用');
      return;
    }

    const confirmed = confirm(`确认核销 ${selectedIds.size} 条费用记录？`);
    if (!confirmed) return;

    try {
      const res = await fetch('/api/expenses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: Array.from(selectedIds),
          status: 'APPROVED'
        })
      });
      const data = await res.json();

      if (data.success) {
        showToast('success', `已核销 ${data.data.count} 条记录`);
        selectedIds.clear();
        await loadExpenses();
      } else {
        showToast('error', data.error || '核销失败');
      }
    } catch (error) {
      showToast('error', '网络错误');
    }
  }

  $: totalPending = expenses.filter(e => e.status === 'PENDING').length;
  $: totalSelectedAmount = expenses
    .filter(e => selectedIds.has(e.id))
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  onMount(async () => {
    await Promise.all([loadExpenses(), loadVehicles()]);
  });
</script>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">费用管理</h1>
      <p class="text-gray-500 mt-1">共 {total} 条费用记录</p>
    </div>
    <div class="flex gap-2">
      {#if $isAdmin && selectedIds.size > 0}
        <button class="btn btn-success" on:click={handleBatchApprove}>
          批量核销 ({selectedIds.size})
        </button>
      {/if}
      <button class="btn btn-primary" on:click={() => showAddModal = true}>
        新增费用
      </button>
    </div>
  </div>

  <!-- 统计卡片 - 表格与统计联动 -->
  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <div class="stat-card">
      <div class="text-sm text-gray-500">待核销费用</div>
      <div class="text-2xl font-bold text-amber-600">
        {totalPending} 条
      </div>
    </div>
    <div class="stat-card">
      <div class="text-sm text-gray-500">已选金额</div>
      <div class="text-2xl font-bold text-blue-600">
        {formatCurrency(totalSelectedAmount)}
      </div>
    </div>
    <div class="stat-card">
      <div class="text-sm text-gray-500">已选记录</div>
      <div class="text-2xl font-bold text-gray-900">
        {selectedIds.size} 条
      </div>
    </div>
  </div>

  <!-- 筛选 -->
  <div class="card p-4">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">费用类型</label>
        <select bind:value={filterType} class="select" on:change={handleFilter}>
          <option value="">全部类型</option>
          {#each Object.entries(EXPENSE_TYPES) as [key, value]}
            <option value={key}>{value.label}</option>
          {/each}
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">状态</label>
        <select bind:value={filterStatus} class="select" on:change={handleFilter}>
          <option value="">全部状态</option>
          {#each Object.entries(EXPENSE_STATUSES) as [key, value]}
            <option value={key}>{value.label}</option>
          {/each}
        </select>
      </div>
      <div class="flex items-end">
        <button class="btn btn-primary w-full md:w-auto" on:click={handleFilter}>
          筛选
        </button>
      </div>
    </div>
  </div>

  <!-- 费用列表 -->
  <div class="card">
    {#if loading}
      <div class="card-body">
        <Loading />
      </div>
    {:else if expenses.length === 0}
      <div class="card-body">
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-title">暂无费用记录</div>
          <div class="empty-state-description">点击"新增费用"添加第一条记录</div>
        </div>
      </div>
    {:else}
      <div class="table-container">
        <table class="table">
          <thead>
            <tr>
              {#if $isAdmin}
                <th class="w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === expenses.length}
                    indeterminate={selectedIds.size > 0 && selectedIds.size < expenses.length}
                    on:change={() => {
                      if (selectedIds.size === expenses.length) {
                        selectedIds.clear();
                      } else {
                        expenses.forEach(e => selectedIds.add(e.id));
                      }
                    }}
                    class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
              {/if}
              <th>车牌号</th>
              <th>费用类型</th>
              <th>金额</th>
              <th>描述</th>
              <th>状态</th>
              <th>创建人</th>
              <th>创建时间</th>
            </tr>
          </thead>
          <tbody>
            {#each expenses as expense}
              <tr class={selectedIds.has(expense.id) ? 'bg-blue-50' : ''}>
                {#if $isAdmin}
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(expense.id)}
                      disabled={expense.status !== 'PENDING'}
                      on:change={() => {
                        if (selectedIds.has(expense.id)) {
                          selectedIds.delete(expense.id);
                        } else {
                          selectedIds.add(expense.id);
                        }
                        selectedIds = new Set(selectedIds);
                      }}
                      class="rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                    />
                  </td>
                {/if}
                <td class="font-medium">{expense.vehicle?.plateNumber || '-'}</td>
                <td>
                  <span class="badge {EXPENSE_TYPES[expense.type as keyof typeof EXPENSE_TYPES]?.bgColor || 'bg-gray-100'}">
                    {EXPENSE_TYPES[expense.type as keyof typeof EXPENSE_TYPES]?.label || expense.type}
                  </span>
                </td>
                <td class="font-semibold text-gray-900">{formatCurrency(expense.amount)}</td>
                <td class="max-w-xs truncate" title={expense.description}>{expense.description || '-'}</td>
                <td>
                  <span class="badge {EXPENSE_STATUSES[expense.status as keyof typeof EXPENSE_STATUSES]?.bgColor || 'bg-gray-100'}">
                    {EXPENSE_STATUSES[expense.status as keyof typeof EXPENSE_STATUSES]?.label || expense.status}
                  </span>
                </td>
                <td>{expense.createdBy?.name || '-'}</td>
                <td>{formatDate(expense.createdAt)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

<!-- 新增费用模态框 -->
<Modal show={showAddModal} title="新增费用" on:close={() => showAddModal = false}>
  <div slot="body" class="modal-body">
    <div class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">关联车辆 <span class="text-red-500">*</span></label>
        <select bind:value={newExpense.vehicleId} class="select">
          <option value="">请选择车辆</option>
          {#each vehicles as v}
            <option value={v.id}>{v.plateNumber} - {v.brand} {v.model}</option>
          {/each}
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">费用类型 <span class="text-red-500">*</span></label>
        <select bind:value={newExpense.type} class="select">
          {#each Object.entries(EXPENSE_TYPES) as [key, value]}
            <option value={key}>{value.label}</option>
          {/each}
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">金额 <span class="text-red-500">*</span></label>
        <input type="number" bind:value={newExpense.amount} class="input" min="0" step="0.01" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">描述</label>
        <textarea bind:value={newExpense.description} class="input" rows="3" placeholder="费用说明"></textarea>
      </div>
    </div>
  </div>
  <div slot="footer" class="modal-footer">
    <button class="btn btn-secondary" on:click={() => showAddModal = false} disabled={submitting}>取消</button>
    <button class="btn btn-primary" on:click={handleAddExpense} disabled={submitting}>
      {#if submitting}提交中...{:else}添加{/if}
    </button>
  </div>
</Modal>
