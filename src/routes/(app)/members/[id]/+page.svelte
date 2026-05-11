<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { toastStore } from '$lib/stores/toast';
  import { userStore } from '$lib/stores/user';
  import Loading from '$lib/components/Loading.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import SummaryCard from '$lib/components/SummaryCard.svelte';
  import LineChart from '$lib/components/LineChart.svelte';
  import {
    formatNumber,
    formatDate,
    formatDateTime,
    getBMIStatus,
    getMetricLabel,
    getMetricUnit,
    getAlertLevelColor,
    getAlertLevelLabel,
    getAlertStatusColor,
    getAlertStatusLabel,
    getSessionStatusColor,
    getSessionStatusLabel
  } from '$lib/utils';
  import type { Member, Measurement, Session, Alert } from '@prisma/client';

  let member: (Member & {
    measurements: (Measurement & { user: { name: string } })[];
    sessions: (Session & { user: { name: string } })[];
    alerts: Alert[];
  }) | null = null;
  let isLoading = true;
  let error = '';
  let activeTab = 'overview';
  let showAddMeasurementModal = false;
  let showAddSessionModal = false;

  let newMeasurement = {
    heightCm: '',
    weightKg: '',
    bodyFatPct: '',
    muscleMass: '',
    waterPct: '',
    bmr: '',
    waistCm: '',
    hipCm: '',
    chestCm: '',
    armCm: '',
    thighCm: '',
    notes: ''
  };

  let newSession = {
    trainerName: '',
    sessionType: '',
    scheduledAt: '',
    notes: ''
  };

  let isSubmitting = false;

  const allMetrics = [
    'heightCm', 'weightKg', 'bodyFatPct', 'muscleMass', 'waterPct', 'bmr',
    'bmi', 'waistCm', 'hipCm', 'chestCm', 'armCm', 'thighCm'
  ];

  function getMeasurementValue(m: any, key: string): number | null {
    const val = m[key];
    return val === null || val === undefined ? null : val;
  }

  function getBMIStatusLabel(m: any): string {
    const bmi = getMeasurementValue(m, 'bmi');
    if (bmi === null) return '';
    return getBMIStatus(bmi).label;
  }

  function getBMIStatusColor(m: any): string {
    const bmi = getMeasurementValue(m, 'bmi');
    if (bmi === null) return '';
    return getBMIStatus(bmi).color;
  }

  async function fetchMember() {
    isLoading = true;
    error = '';
    const id = $page.params.id;

    try {
      const response = await fetch('/api/members/' + id);
      if (response.ok) {
        member = await response.json();
      } else {
        error = '获取会员信息失败';
      }
    } catch {
      error = '网络错误，请稍后重试';
    } finally {
      isLoading = false;
    }
  }

  async function handleAddMeasurement() {
    if (!newMeasurement.heightCm || !newMeasurement.weightKg) {
      toastStore.error('请填写身高和体重');
      return;
    }

    isSubmitting = true;
    try {
      const response = await fetch('/api/measurements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: $page.params.id,
          heightCm: parseFloat(newMeasurement.heightCm),
          weightKg: parseFloat(newMeasurement.weightKg),
          bodyFatPct: newMeasurement.bodyFatPct ? parseFloat(newMeasurement.bodyFatPct) : null,
          muscleMass: newMeasurement.muscleMass ? parseFloat(newMeasurement.muscleMass) : null,
          waterPct: newMeasurement.waterPct ? parseFloat(newMeasurement.waterPct) : null,
          bmr: newMeasurement.bmr ? parseFloat(newMeasurement.bmr) : null,
          waistCm: newMeasurement.waistCm ? parseFloat(newMeasurement.waistCm) : null,
          hipCm: newMeasurement.hipCm ? parseFloat(newMeasurement.hipCm) : null,
          chestCm: newMeasurement.chestCm ? parseFloat(newMeasurement.chestCm) : null,
          armCm: newMeasurement.armCm ? parseFloat(newMeasurement.armCm) : null,
          thighCm: newMeasurement.thighCm ? parseFloat(newMeasurement.thighCm) : null,
          notes: newMeasurement.notes || null
        })
      });

      if (response.ok) {
        toastStore.success('体测数据录入成功');
        showAddMeasurementModal = false;
        newMeasurement = {
          heightCm: '',
          weightKg: '',
          bodyFatPct: '',
          muscleMass: '',
          waterPct: '',
          bmr: '',
          waistCm: '',
          hipCm: '',
          chestCm: '',
          armCm: '',
          thighCm: '',
          notes: ''
        };
        fetchMember();
      } else {
        const data = await response.json();
        toastStore.error(data.message || '录入失败');
      }
    } catch {
      toastStore.error('网络错误');
    } finally {
      isSubmitting = false;
    }
  }

  async function handleAddSession() {
    if (!newSession.trainerName) {
      toastStore.error('请填写教练姓名');
      return;
    }

    isSubmitting = true;
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: $page.params.id,
          trainerName: newSession.trainerName,
          sessionType: newSession.sessionType || null,
          scheduledAt: newSession.scheduledAt || new Date().toISOString(),
          notes: newSession.notes || null
        })
      });

      if (response.ok) {
        toastStore.success('课时记录添加成功');
        showAddSessionModal = false;
        newSession = {
          trainerName: '',
          sessionType: '',
          scheduledAt: '',
          notes: ''
        };
        fetchMember();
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

  async function handleSessionStatusChange(sessionId: string, status: string) {
    try {
      const response = await fetch('/api/sessions/' + sessionId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        toastStore.success('状态更新成功');
        fetchMember();
      } else {
        const data = await response.json();
        toastStore.error(data.message || '更新失败');
      }
    } catch {
      toastStore.error('网络错误');
    }
  }

  async function handleAlertAcknowledge(alertId: string) {
    try {
      const response = await fetch('/api/alerts/' + alertId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'acknowledge' })
      });

      if (response.ok) {
        toastStore.success('已确认告警');
        fetchMember();
      } else {
        const data = await response.json();
        toastStore.error(data.message || '操作失败');
      }
    } catch {
      toastStore.error('网络错误');
    }
  }

  $: latestMeasurement = member && member.measurements.length > 0 ? member.measurements[0] : null;
  $: previousMeasurement = member && member.measurements.length > 1 ? member.measurements[1] : null;

  $: weightChange = previousMeasurement && latestMeasurement
    ? ((latestMeasurement.weightKg - previousMeasurement.weightKg) / previousMeasurement.weightKg) * 100
    : null;

  $: bodyFatChange = previousMeasurement && latestMeasurement && previousMeasurement.bodyFatPct && latestMeasurement.bodyFatPct
    ? ((latestMeasurement.bodyFatPct - previousMeasurement.bodyFatPct) / previousMeasurement.bodyFatPct) * 100
    : null;

  $: chartData = {
    labels: member ? [...member.measurements].reverse().map((m) => formatDate(m.measuredAt)) : [],
    datasets: [
      {
        label: '体重 (kg)',
        data: member ? [...member.measurements].reverse().map((m) => m.weightKg) : []
      },
      {
        label: '体脂率 (%)',
        data: member ? [...member.measurements].reverse().map((m) => m.bodyFatPct || 0) : []
      }
    ]
  };

  $: bodyChartData = {
    labels: member ? [...member.measurements].reverse().map((m) => formatDate(m.measuredAt)) : [],
    datasets: [
      {
        label: '腰围 (cm)',
        data: member ? [...member.measurements].reverse().map((m) => m.waistCm || 0) : []
      },
      {
        label: '臀围 (cm)',
        data: member ? [...member.measurements].reverse().map((m) => m.hipCm || 0) : []
      }
    ]
  };

  $: remainingSessions = member ? member.totalSessions - member.usedSessions : 0;

  onMount(fetchMember);
</script>

<div class="space-y-6">
  {#if isLoading}
    <Loading />
  {:else if error}
    <div class="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
  {:else if !member}
    <EmptyState title="会员不存在" icon="❌" />
  {:else}
    <div class="card">
      <div class="card-body">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-2xl font-bold">
              {member.name.charAt(0)}
            </div>
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{member.name}</h1>
              <p class="text-sm text-gray-500">
                {member.gender || '未填写'} · {member.phone || '未填写电话'} · {member.email || '未填写邮箱'}
              </p>
              {#if member.notes}
                <p class="text-sm text-gray-600 mt-1">📝 {member.notes}</p>
              {/if}
            </div>
          </div>
          <div class="flex gap-2">
            <button class="btn btn-primary" on:click={() => (showAddMeasurementModal = true)}>
              📊 录入体测
            </button>
            <button class="btn btn-secondary" on:click={() => (showAddSessionModal = true)}>
              📅 记录课时
            </button>
          </div>
        </div>
      </div>
    </div>

    {#if latestMeasurement}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="最新体重"
          value={formatNumber(latestMeasurement.weightKg) + ' kg'}
          change={weightChange}
          icon="⚖️"
          colorClass="border-blue-200 bg-blue-50"
          positiveIsGood={false}
        />
        <SummaryCard
          title="体脂率"
          value={formatNumber(latestMeasurement.bodyFatPct) + '%'}
          change={bodyFatChange}
          icon="🔥"
          colorClass="border-orange-200 bg-orange-50"
          positiveIsGood={false}
        />
        <SummaryCard
          title="BMI"
          value={formatNumber(latestMeasurement.bmi)}
          icon="📏"
          colorClass="border-green-200 bg-green-50"
        />
        <SummaryCard
          title="剩余课时"
          value={remainingSessions + '/' + member.totalSessions}
          icon="⏳"
          colorClass="border-purple-200 bg-purple-50"
        />
      </div>
    {/if}

    <div class="flex gap-2 border-b border-gray-200">
      <button
        class={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === 'overview' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        on:click={() => (activeTab = 'overview')}
      >
        概览
      </button>
      <button
        class={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === 'history' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        on:click={() => (activeTab = 'history')}
      >
        历史记录
      </button>
      <button
        class={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === 'sessions' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        on:click={() => (activeTab = 'sessions')}
      >
        课时记录
      </button>
      <button
        class={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === 'alerts' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        on:click={() => (activeTab = 'alerts')}
      >
        告警 ({member.alerts.filter((a) => a.status === 'OPEN').length})
      </button>
    </div>

    {#if activeTab === 'overview'}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card">
          <div class="card-header">
            <h3 class="font-semibold text-gray-900">体重与体脂趋势</h3>
          </div>
          <div class="card-body">
            {#if member.measurements.length < 2}
              <EmptyState title="数据不足" description="至少需要2次体测记录才能显示趋势" icon="📈" />
            {:else}
              <LineChart
                data={chartData}
                height={250}
              />
            {/if}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="font-semibold text-gray-900">围度变化</h3>
          </div>
          <div class="card-body">
            {#if member.measurements.length < 2}
              <EmptyState title="数据不足" icon="📐" />
            {:else}
              <LineChart
                data={bodyChartData}
                height={250}
              />
            {/if}
          </div>
        </div>

        {#if latestMeasurement}
          <div class="card lg:col-span-2">
            <div class="card-header">
              <h3 class="font-semibold text-gray-900">最新体测详情 ({formatDate(latestMeasurement.measuredAt)})</h3>
            </div>
            <div class="card-body">
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {#each allMetrics as metric}
                  {#if getMeasurementValue(latestMeasurement, metric) !== null}
                    <div class="text-center p-3 bg-gray-50 rounded-lg">
                      <p class="text-xs text-gray-500">{getMetricLabel(metric)}</p>
                      <p class="font-semibold text-gray-900">
                        {formatNumber(getMeasurementValue(latestMeasurement, metric))}{getMetricUnit(metric)}
                      </p>
                      {#if metric === 'bmi'}
                        <span class={`text-xs ${getBMIStatusColor(latestMeasurement)}`}>
                          {getBMIStatusLabel(latestMeasurement)}
                        </span>
                      {/if}
                    </div>
                  {/if}
                {/each}
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}

    {#if activeTab === 'history'}
      <div class="card">
        <div class="card-body">
          {#if member.measurements.length === 0}
            <EmptyState title="暂无体测记录" description="点击上方按钮录入第一次体测数据" icon="📊" />
          {:else}
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>录入人</th>
                    <th>身高</th>
                    <th>体重</th>
                    <th>体脂率</th>
                    <th>肌肉质量</th>
                    <th>BMI</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {#each member.measurements as measurement}
                    <tr>
                      <td>{formatDateTime(measurement.measuredAt)}</td>
                      <td>{measurement.user.name}</td>
                      <td>{formatNumber(measurement.heightCm)} cm</td>
                      <td>{formatNumber(measurement.weightKg)} kg</td>
                      <td>{formatNumber(measurement.bodyFatPct)}%</td>
                      <td>{formatNumber(measurement.muscleMass)} kg</td>
                      <td>
                        {formatNumber(measurement.bmi)}
                        {#if measurement.bmi}
                          <span class={`text-xs ml-1 ${getBMIStatus(measurement.bmi).color}`}>
                            ({getBMIStatus(measurement.bmi).label})
                          </span>
                        {/if}
                      </td>
                      <td>
                        <button class="text-primary-600 hover:text-primary-800 text-sm">
                          查看详情
                        </button>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}
        </div>
      </div>
    {/if}

    {#if activeTab === 'sessions'}
      <div class="card">
        <div class="card-body">
          {#if member.sessions.length === 0}
            <EmptyState title="暂无课时记录" description="点击上方按钮记录第一节课" icon="📅" />
          {:else}
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>教练</th>
                    <th>类型</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {#each member.sessions as session}
                    <tr>
                      <td>{formatDateTime(session.scheduledAt || new Date())}</td>
                      <td>{session.trainerName}</td>
                      <td>{session.sessionType || '-'}</td>
                      <td>
                        <span class={`badge ${getSessionStatusColor(session.status)}`}>
                          {getSessionStatusLabel(session.status)}
                        </span>
                      </td>
                      <td>
                        {#if session.status === 'SCHEDULED'}
                          <button
                            class="text-primary-600 hover:text-primary-800 text-sm mr-2"
                            on:click={() => handleSessionStatusChange(session.id, 'IN_PROGRESS')}
                          >
                            开始
                          </button>
                        {/if}
                        {#if session.status === 'IN_PROGRESS'}
                          <button
                            class="text-green-600 hover:text-green-800 text-sm"
                            on:click={() => handleSessionStatusChange(session.id, 'COMPLETED')}
                          >
                            完成
                          </button>
                        {/if}
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}
        </div>
      </div>
    {/if}

    {#if activeTab === 'alerts'}
      <div class="card">
        <div class="card-body">
          {#if member.alerts.length === 0}
            <EmptyState title="暂无告警" description="所有指标正常" icon="✅" />
          {:else}
            <div class="space-y-3">
              {#each member.alerts as alert}
                <div class="border border-gray-100 rounded-lg p-4">
                  <div class="flex items-start justify-between">
                    <div class="flex items-start gap-3">
                      <span class={`badge ${getAlertLevelColor(alert.level)}`}>
                        {getAlertLevelLabel(alert.level)}
                      </span>
                      <div>
                        <h4 class="font-medium text-gray-900">{alert.title}</h4>
                        {#if alert.description}
                          <p class="text-sm text-gray-600 mt-1">{alert.description}</p>
                        {/if}
                        <p class="text-xs text-gray-400 mt-2">{formatDateTime(alert.triggeredAt)}</p>
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class={`badge ${getAlertStatusColor(alert.status)}`}>
                        {getAlertStatusLabel(alert.status)}
                      </span>
                      {#if alert.status === 'OPEN'}
                        <button
                          class="btn btn-secondary text-xs"
                          on:click={() => handleAlertAcknowledge(alert.id)}
                        >
                          确认
                        </button>
                      {/if}
                    </div>
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    {/if}
  {/if}
</div>

<Modal
  title="录入体测数据"
  bind:open={showAddMeasurementModal}
  onClose={() => (showAddMeasurementModal = false)}
>
  <form on:submit|preventDefault={handleAddMeasurement} class="space-y-4">
    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="label">身高 (cm) <span class="text-red-500">*</span></label>
        <input
          type="number"
          step="0.1"
          class="input"
          bind:value={newMeasurement.heightCm}
          placeholder="170"
          required
        />
      </div>
      <div>
        <label class="label">体重 (kg) <span class="text-red-500">*</span></label>
        <input
          type="number"
          step="0.1"
          class="input"
          bind:value={newMeasurement.weightKg}
          placeholder="70"
          required
        />
      </div>
    </div>
    <div class="grid grid-cols-3 gap-4">
      <div>
        <label class="label">体脂率 (%)</label>
        <input
          type="number"
          step="0.1"
          class="input"
          bind:value={newMeasurement.bodyFatPct}
          placeholder="20"
        />
      </div>
      <div>
        <label class="label">肌肉 (kg)</label>
        <input
          type="number"
          step="0.1"
          class="input"
          bind:value={newMeasurement.muscleMass}
          placeholder="50"
        />
      </div>
      <div>
        <label class="label">水分率 (%)</label>
        <input
          type="number"
          step="0.1"
          class="input"
          bind:value={newMeasurement.waterPct}
          placeholder="55"
        />
      </div>
    </div>
    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="label">基础代谢</label>
        <input
          type="number"
          class="input"
          bind:value={newMeasurement.bmr}
          placeholder="1500"
        />
      </div>
      <div>
        <label class="label">腰围 (cm)</label>
        <input
          type="number"
          step="0.1"
          class="input"
          bind:value={newMeasurement.waistCm}
          placeholder="80"
        />
      </div>
    </div>
    <div class="grid grid-cols-4 gap-4">
      <div>
        <label class="label">臀围</label>
        <input type="number" step="0.1" class="input" bind:value={newMeasurement.hipCm} />
      </div>
      <div>
        <label class="label">胸围</label>
        <input type="number" step="0.1" class="input" bind:value={newMeasurement.chestCm} />
      </div>
      <div>
        <label class="label">臂围</label>
        <input type="number" step="0.1" class="input" bind:value={newMeasurement.armCm} />
      </div>
      <div>
        <label class="label">腿围</label>
        <input type="number" step="0.1" class="input" bind:value={newMeasurement.thighCm} />
      </div>
    </div>
    <div>
      <label class="label">备注</label>
      <textarea
        class="input"
        rows="2"
        bind:value={newMeasurement.notes}
        placeholder="训练状态、饮食情况等"
      />
    </div>
    <div class="flex justify-end gap-3 pt-4">
      <button type="button" class="btn btn-secondary" on:click={() => (showAddMeasurementModal = false)}>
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

<Modal
  title="记录课时"
  bind:open={showAddSessionModal}
  onClose={() => (showAddSessionModal = false)}
>
  <form on:submit|preventDefault={handleAddSession} class="space-y-4">
    <div>
      <label class="label">教练姓名 <span class="text-red-500">*</span></label>
      <input
        type="text"
        class="input"
        bind:value={newSession.trainerName}
        placeholder="张教练"
        required
      />
    </div>
    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="label">课程类型</label>
        <select class="select" bind:value={newSession.sessionType}>
          <option value="">请选择</option>
          <option value="力量训练">力量训练</option>
          <option value="有氧训练">有氧训练</option>
          <option value="拉伸恢复">拉伸恢复</option>
          <option value="HIIT">HIIT</option>
          <option value="功能训练">功能训练</option>
          <option value="核心训练">核心训练</option>
        </select>
      </div>
      <div>
        <label class="label">预约时间</label>
        <input
          type="datetime-local"
          class="input"
          bind:value={newSession.scheduledAt}
        />
      </div>
    </div>
    <div>
      <label class="label">备注</label>
      <textarea
        class="input"
        rows="2"
        bind:value={newSession.notes}
        placeholder="课程内容、会员表现等"
      />
    </div>
    <div class="flex justify-end gap-3 pt-4">
      <button type="button" class="btn btn-secondary" on:click={() => (showAddSessionModal = false)}>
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
