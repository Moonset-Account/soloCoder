<script lang="ts">
  import { onMount } from 'svelte';
  import { showToast } from '$lib/stores';
  import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '$lib/constants';
  import { formatDateTime } from '$lib/utils';
  import Loading from '$lib/components/Loading.svelte';

  let loading = true;
  let audits: any[] = [];
  let total = 0;
  let page = 1;
  let pageSize = 20;

  let filterAction = '';
  let filterEntity = '';
  let filterUser = '';

  async function loadAudits() {
    loading = true;
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize)
      });
      if (filterAction) params.append('action', filterAction);
      if (filterEntity) params.append('entity', filterEntity);
      if (filterUser) params.append('userId', filterUser);

      const res = await fetch(`/api/audits?${params}`);
      const data = await res.json();

      if (data.success) {
        audits = data.data.items || [];
        total = data.data.total || 0;
      }
    } catch (error) {
      showToast('error', '网络错误');
    } finally {
      loading = false;
    }
  }

  function getActionLabel(action: string): string {
    return AUDIT_ACTIONS[action as keyof typeof AUDIT_ACTIONS]?.label || action;
  }

  function getActionBadge(action: string): string {
    return AUDIT_ACTIONS[action as keyof typeof AUDIT_ACTIONS]?.bgColor || 'bg-gray-100';
  }

  function getEntityLabel(entity: string): string {
    return AUDIT_ENTITIES[entity as keyof typeof AUDIT_ENTITIES]?.label || entity;
  }

  onMount(loadAudits);
</script>

<div class="space-y-6">
  <div>
    <h1 class="text-2xl font-bold text-gray-900">操作日志</h1>
    <p class="text-gray-500 mt-1">系统操作留痕，共 {total} 条记录</p>
  </div>

  <!-- 筛选 -->
  <div class="card p-4">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">操作类型</label>
        <select bind:value={filterAction} class="select" on:change={() => { page = 1; loadAudits(); }}>
          <option value="">全部操作</option>
          {#each Object.entries(AUDIT_ACTIONS) as [key, value]}
            <option value={key}>{value.label}</option>
          {/each}
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">操作对象</label>
        <select bind:value={filterEntity} class="select" on:change={() => { page = 1; loadAudits(); }}>
          <option value="">全部对象</option>
          {#each Object.entries(AUDIT_ENTITIES) as [key, value]}
            <option value={key}>{value.label}</option>
          {/each}
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">操作人</label>
        <input
          type="text"
          bind:value={filterUser}
          class="input"
          placeholder="输入用户名"
          on:keydown={(e) => e.key === 'Enter' && loadAudits()}
        />
      </div>
      <div class="flex items-end">
        <button class="btn btn-primary w-full md:w-auto" on:click={() => { page = 1; loadAudits(); }}>
          筛选
        </button>
      </div>
    </div>
  </div>

  <!-- 日志列表 -->
  <div class="card">
    {#if loading}
      <div class="card-body">
        <Loading />
      </div>
    {:else if audits.length === 0}
      <div class="card-body">
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <div class="empty-state-title">暂无操作日志</div>
        </div>
      </div>
    {:else}
      <div class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th>操作时间</th>
              <th>操作人</th>
              <th>操作类型</th>
              <th>操作对象</th>
              <th>对象ID</th>
              <th>详情</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {#each audits as audit}
              <tr>
                <td class="text-gray-600">{formatDateTime(audit.createdAt)}</td>
                <td class="font-medium">{audit.user?.name || '-'}</td>
                <td>
                  <span class="badge {getActionBadge(audit.action)}">
                    {getActionLabel(audit.action)}
                  </span>
                </td>
                <td>{getEntityLabel(audit.entity)}</td>
                <td class="text-sm text-gray-500">{audit.entityId}</td>
                <td class="max-w-xs">
                  {#if audit.details}
                    <details class="cursor-pointer">
                      <summary class="text-blue-600 text-sm">查看详情</summary>
                      <pre class="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto max-h-32">
                        {JSON.stringify(audit.details, null, 2)}
                      </pre>
                    </details>
                  {:else}
                    <span class="text-gray-400">-</span>
                  {/if}
                </td>
                <td class="text-sm text-gray-500">{audit.ipAddress || '-'}</td>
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
              on:click={() => { page--; loadAudits(); }}
            >
              上一页
            </button>
            <button
              class="btn btn-secondary"
              disabled={page * pageSize >= total}
              on:click={() => { page++; loadAudits(); }}
            >
              下一页
            </button>
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>
