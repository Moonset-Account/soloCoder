<script lang="ts">
  import { onMount } from 'svelte';
  import { toastStore } from '$lib/stores/toast';
  import Loading from '$lib/components/Loading.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import DateRangePicker from '$lib/components/DateRangePicker.svelte';
  import {
    formatDateTime,
    getSessionStatusColor,
    getSessionStatusLabel
  } from '$lib/utils';
  import type { Session, Member } from '@prisma/client';

  let sessions: (Session & {
    member: { id: string; name: string };
    user: { id: string; name: string };
  })[] = [];
  let members: (Member & { _count: any })[] = [];
  let isLoading = true;
  let error = '';
  let selectedMemberId = '';
  let selectedStatus = '';
  let startDate = '';
  let endDate = '';

  async function fetchSessions() {
    isLoading = true;
    error = '';

    try {
      let url = '/api/sessions';
      const params = new URLSearchParams();
      if (selectedMemberId) params.append('memberId', selectedMemberId);
      if (selectedStatus) params.append('status', selectedStatus);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      const queryString = params.toString();
      if (queryString) url += '?' + queryString;

      const response = await fetch(url);
      if (response.ok) {
        sessions = await response.json();
      } else {
        error = '获取课时记录失败';
      }
    } catch {
      error = '网络错误，请稍后重试';
    } finally {
      isLoading = false;
    }
  }

  async function fetchMembers() {
    try {
      const response = await fetch('/api/members');
      if (response.ok) {
        members = await response.json();
      }
    } catch {
      // ignore
    }
  }

  async function handleStatusChange(sessionId: string, status: string) {
    try {
      const response = await fetch('/api/sessions/' + sessionId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        toastStore.success('状态更新成功');
        fetchSessions();
      } else {
        const data = await response.json();
        toastStore.error(data.message || '更新失败');
      }
    } catch {
      toastStore.error('网络错误');
    }
  }

  function handleDateRangeChange(e: CustomEvent<{ startDate: string; endDate: string }>) {
    startDate = e.detail.startDate;
    endDate = e.detail.endDate;
    fetchSessions();
  }

  onMount(() => {
    fetchSessions();
    fetchMembers();
  });

  $: completedCount = sessions.filter((s) => s.status === 'COMPLETED').length;
  $: inProgressCount = sessions.filter((s) => s.status === 'IN_PROGRESS').length;
  $: scheduledCount = sessions.filter((s) => s.status === 'SCHEDULED').length;
</script>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">课时管理</h1>
      <p class="text-gray-500 text-sm">管理所有课时记录和进度</p>
    </div>
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div class="card p-4">
      <p class="text-sm text-gray-500">已完成</p>
      <p class="text-2xl font-bold text-green-600">{completedCount}</p>
    </div>
    <div class="card p-4">
      <p class="text-sm text-gray-500">进行中</p>
      <p class="text-2xl font-bold text-blue-600">{inProgressCount}</p>
    </div>
    <div class="card p-4">
      <p class="text-sm text-gray-500">待预约</p>
      <p class="text-2xl font-bold text-gray-600">{scheduledCount}</p>
    </div>
  </div>

  <div class="card">
    <div class="card-header flex flex-col sm:flex-row sm:items-center gap-4">
      <div class="flex items-center gap-2">
        <label class="text-sm text-gray-600">会员：</label>
        <select class="select w-auto" on:change={() => fetchSessions()} bind:value={selectedMemberId}>
          <option value="">全部会员</option>
          {#each members as member}
            <option value={member.id}>{member.name}</option>
          {/each}
        </select>
      </div>
      <div class="flex items-center gap-2">
        <label class="text-sm text-gray-600">状态：</label>
        <select class="select w-auto" on:change={() => fetchSessions()} bind:value={selectedStatus}>
          <option value="">全部状态</option>
          <option value="SCHEDULED">已预约</option>
          <option value="IN_PROGRESS">进行中</option>
          <option value="COMPLETED">已完成</option>
          <option value="CANCELLED">已取消</option>
          <option value="NO_SHOW">未到场</option>
        </select>
      </div>
      <DateRangePicker
        bind:startDate
        bind:endDate
        on:change={handleDateRangeChange}
      />
    </div>
    <div class="card-body">
      {#if isLoading}
        <Loading />
      {:else if error}
        <div class="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
      {:else if sessions.length === 0}
        <EmptyState title="暂无课时记录" icon="📅" />
      {:else}
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>会员</th>
                <th>教练</th>
                <th>类型</th>
                <th>预约时间</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {#each sessions as session}
                <tr>
                  <td>
                    <a
                      href={'/members/' + session.member.id}
                      class="text-primary-600 hover:text-primary-800"
                    >
                      {session.member.name}
                    </a>
                  </td>
                  <td>{session.trainerName}</td>
                  <td>{session.sessionType || '-'}</td>
                  <td>{formatDateTime(session.scheduledAt || new Date())}</td>
                  <td>
                    <span class={`badge ${getSessionStatusColor(session.status)}`}>
                      {getSessionStatusLabel(session.status)}
                    </span>
                  </td>
                  <td>
                    <div class="flex gap-2">
                      {#if session.status === 'SCHEDULED'}
                        <button
                          class="text-primary-600 hover:text-primary-800 text-sm"
                          on:click={() => handleStatusChange(session.id, 'IN_PROGRESS')}
                        >
                          开始
                        </button>
                      {/if}
                      {#if session.status === 'IN_PROGRESS'}
                        <button
                          class="text-green-600 hover:text-green-800 text-sm"
                          on:click={() => handleStatusChange(session.id, 'COMPLETED')}
                        >
                          完成
                        </button>
                      {/if}
                      {#if session.status === 'SCHEDULED'}
                        <button
                          class="text-red-600 hover:text-red-800 text-sm"
                          on:click={() => handleStatusChange(session.id, 'CANCELLED')}
                        >
                          取消
                        </button>
                      {/if}
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  </div>
</div>
