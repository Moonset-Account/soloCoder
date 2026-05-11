<script lang="ts">
  import { onMount } from 'svelte';
  import { toastStore } from '$lib/stores/toast';
  import { userStore } from '$lib/stores/user';
  import Loading from '$lib/components/Loading.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import SummaryCard from '$lib/components/SummaryCard.svelte';
  import type { Member } from '@prisma/client';

  let members: (Member & {
    _count: { measurements: number; sessions: number; alerts: number };
  })[] = [];
  let isLoading = true;
  let error = '';
  let searchQuery = '';
  let showAddModal = false;

  let newMember = {
    name: '',
    gender: '',
    phone: '',
    email: '',
    totalSessions: 0,
    notes: ''
  };

  let isSubmitting = false;

  async function fetchMembers() {
    isLoading = true;
    error = '';
    try {
      const response = await fetch('/api/members');
      if (response.ok) {
        members = await response.json();
      } else {
        error = '获取会员列表失败';
      }
    } catch {
      error = '网络错误，请稍后重试';
    } finally {
      isLoading = false;
    }
  }

  async function handleAddMember() {
    if (!newMember.name.trim()) {
      toastStore.error('请输入会员姓名');
      return;
    }

    isSubmitting = true;
    try {
      const response = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newMember.name,
          gender: newMember.gender || null,
          phone: newMember.phone || null,
          email: newMember.email || null,
          totalSessions: parseInt(String(newMember.totalSessions)) || 0,
          notes: newMember.notes || null
        })
      });

      if (response.ok) {
        toastStore.success('会员添加成功');
        showAddModal = false;
        newMember = {
          name: '',
          gender: '',
          phone: '',
          email: '',
          totalSessions: 0,
          notes: ''
        };
        fetchMembers();
      } else {
        const data = await response.json();
        toastStore.error(data.message || '添加失败');
      }
    } catch {
      toastStore.error('网络错误');
    } finally {
      isSubmitting = false;
    }
  }

  async function handleDeleteMember(id: string, name: string) {
    if (!confirm('确定要删除会员"' + name + '"吗？此操作不可恢复。')) {
      return;
    }

    try {
      const response = await fetch('/api/members/' + id, {
        method: 'DELETE'
      });

      if (response.ok) {
        toastStore.success('删除成功');
        fetchMembers();
      } else {
        const data = await response.json();
        toastStore.error(data.message || '删除失败');
      }
    } catch {
      toastStore.error('网络错误');
    }
  }

  $: filteredMembers = members.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.phone && m.phone.includes(searchQuery))
  );

  $: totalMembers = members.length;
  $: totalSessions = members.reduce((sum, m) => sum + m.totalSessions, 0);
  $: usedSessions = members.reduce((sum, m) => sum + m.usedSessions, 0);
  $: remainingSessions = totalSessions - usedSessions;

  onMount(fetchMembers);
</script>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">会员管理</h1>
      <p class="text-gray-500 text-sm">管理所有会员信息和档案</p>
    </div>
    <button class="btn btn-primary" on:click={() => (showAddModal = true)}>
      <span class="mr-2">+</span> 添加会员
    </button>
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <SummaryCard
      title="会员总数"
      value={totalMembers}
      icon="👥"
      colorClass="border-primary-200 bg-primary-50"
    />
    <SummaryCard
      title="总课时数"
      value={totalSessions}
      icon="📅"
      colorClass="border-green-200 bg-green-50"
    />
    <SummaryCard
      title="已用课时"
      value={usedSessions}
      icon="✅"
      colorClass="border-yellow-200 bg-yellow-50"
    />
    <SummaryCard
      title="剩余课时"
      value={remainingSessions}
      icon="⏳"
      colorClass="border-purple-200 bg-purple-50"
    />
  </div>

  <div class="card">
    <div class="card-header">
      <input
        type="text"
        class="input max-w-sm"
        placeholder="搜索会员姓名或电话..."
        bind:value={searchQuery}
      />
    </div>
    <div class="card-body">
      {#if isLoading}
        <Loading />
      {:else if error}
        <div class="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
      {:else if filteredMembers.length === 0}
        <EmptyState
          title={searchQuery ? '未找到会员' : '暂无会员'}
          description={searchQuery ? '请尝试其他搜索词' : '点击上方按钮添加第一个会员'}
          icon="👥"
        />
      {:else}
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {#each filteredMembers as member}
            <div class="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div class="flex items-start justify-between mb-3">
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold">
                    {member.name.charAt(0)}
                  </div>
                  <div>
                    <h3 class="font-semibold text-gray-900">{member.name}</h3>
                    <p class="text-xs text-gray-500">
                      {member.gender || '未知'} · {member.phone || '未填写'}
                    </p>
                  </div>
                </div>
                <div class="flex gap-1">
                  {#if member._count.alerts > 0}
                    <span class="badge text-red-600 bg-red-100">
                      {member._count.alerts} 告警
                    </span>
                  {/if}
                </div>
              </div>
              <div class="grid grid-cols-3 gap-2 text-xs text-center py-2 border-t border-gray-100 mb-3">
                <div>
                  <p class="text-gray-500">体测</p>
                  <p class="font-semibold text-gray-900">{member._count.measurements}</p>
                </div>
                <div>
                  <p class="text-gray-500">课时</p>
                  <p class="font-semibold text-gray-900">{member._count.sessions}</p>
                </div>
                <div>
                  <p class="text-gray-500">剩余</p>
                  <p class="font-semibold text-gray-900">
                    {member.totalSessions - member.usedSessions}
                  </p>
                </div>
              </div>
              <div class="flex gap-2">
                <a
                  href={'/members/' + member.id}
                  class="btn btn-primary flex-1 text-xs"
                >
                  查看档案
                </a>
                {#if $userStore?.role === 'ADMIN'}
                  <button
                    class="btn btn-secondary text-xs"
                    on:click={() => handleDeleteMember(member.id, member.name)}
                  >
                    删除
                  </button>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</div>

<Modal
  title="添加会员"
  bind:open={showAddModal}
  onClose={() => (showAddModal = false)}
>
  <form on:submit|preventDefault={handleAddMember} class="space-y-4">
    <div>
      <label class="label">姓名 <span class="text-red-500">*</span></label>
      <input
        type="text"
        class="input"
        bind:value={newMember.name}
        placeholder="请输入会员姓名"
        required
      />
    </div>
    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="label">性别</label>
        <select class="select" bind:value={newMember.gender}>
          <option value="">请选择</option>
          <option value="男">男</option>
          <option value="女">女</option>
        </select>
      </div>
      <div>
        <label class="label">总课时</label>
        <input
          type="number"
          class="input"
          bind:value={newMember.totalSessions}
          min="0"
        />
      </div>
    </div>
    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="label">电话</label>
        <input
          type="tel"
          class="input"
          bind:value={newMember.phone}
          placeholder="联系电话"
        />
      </div>
      <div>
        <label class="label">邮箱</label>
        <input
          type="email"
          class="input"
          bind:value={newMember.email}
          placeholder="电子邮箱"
        />
      </div>
    </div>
    <div>
      <label class="label">备注</label>
      <textarea
        class="input"
        rows="3"
        bind:value={newMember.notes}
        placeholder="健康状况、训练目标等"
      />
    </div>
    <div class="flex justify-end gap-3 pt-4">
      <button
        type="button"
        class="btn btn-secondary"
        on:click={() => (showAddModal = false)}
      >
        取消
      </button>
      <button type="submit" class="btn btn-primary" disabled={isSubmitting}>
        {#if isSubmitting}
          保存中...
        {:else}
          保存
        {/if}
      </button>
    </div>
  </form>
</Modal>
