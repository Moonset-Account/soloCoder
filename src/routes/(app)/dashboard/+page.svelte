<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { toastStore } from '$lib/stores/toast';
  import { userStore } from '$lib/stores/user';
  import Loading from '$lib/components/Loading.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import DateRangePicker from '$lib/components/DateRangePicker.svelte';
  import LineChart from '$lib/components/LineChart.svelte';
  import {
    formatNumber,
    formatDate,
    formatDateTime,
    getAlertLevelColor,
    getAlertLevelLabel,
    getAlertStatusColor,
    getAlertStatusLabel
  } from '$lib/utils';
  import type { Member, Measurement, Alert, Session } from '@prisma/client';

  let alerts: (Alert & {
    member: { id: string; name: string };
  })[] = [];
  let members: (Member & {
    measurements: Measurement[];
  })[] = [];
  let isLoading = true;
  let error = '';
  let startDate = '';
  let endDate = '';
  let selectedMemberId = '';
  let activeTab = 'overview';
  let selectedMetrics = ['weightKg', 'bodyFatPct'];

  const availableMetrics = [
    { key: 'weightKg', label: '体重', color: 'rgba(14, 165, 233, 1)' },
    { key: 'bodyFatPct', label: '体脂率', color: 'rgba(249, 115, 22, 1)' },
    { key: 'muscleMass', label: '肌肉质量', color: 'rgba(34, 197, 94, 1)' },
    { key: 'bmi', label: 'BMI', color: 'rgba(168, 85, 247, 1)' },
    { key: 'waistCm', label: '腰围', color: 'rgba(234, 179, 8, 1)' },
    { key: 'waterPct', label: '水分率', color: 'rgba(6, 182, 212, 1)' }
  ];

  async function fetchAlerts() {
    try {
      const response = await fetch('/api/alerts');
      if (response.ok) {
        alerts = await response.json();
      }
    } catch {
      // ignore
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

  async function handleAlertAction(alertId: string, action: 'acknowledge' | 'resolve') {
    try {
      const response = await fetch('/api/alerts/' + alertId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });

      if (response.ok) {
        toastStore.success(action === 'acknowledge' ? '已确认告警' : '已解决告警');
        fetchAlerts();
      } else {
        const data = await response.json();
        toastStore.error(data.message || '操作失败');
      }
    } catch {
      toastStore.error('网络错误');
    }
  }

  function toggleMetric(metricKey: string) {
    const index = selectedMetrics.indexOf(metricKey);
    if (index > -1) {
      if (selectedMetrics.length > 1) {
        selectedMetrics.splice(index, 1);
      }
    } else {
      selectedMetrics.push(metricKey);
    }
  }

  function handleDateRangeChange(e: CustomEvent<{ startDate: string; endDate: string }>) {
    startDate = e.detail.startDate;
    endDate = e.detail.endDate;
  }

  async function loadAll() {
    isLoading = true;
    error = '';
    try {
      await Promise.all([fetchAlerts(), fetchMembers()]);
    } catch {
      error = '加载数据失败';
    } finally {
      isLoading = false;
    }
  }

  onMount(loadAll);

  $: openAlerts = alerts.filter((a) => a.status === 'OPEN');
  $: acknowledgedAlerts = alerts.filter((a) => a.status === 'ACKNOWLEDGED');
  $: dangerAlerts = alerts.filter((a) => a.level === 'DANGER' && a.status !== 'RESOLVED');

  $: selectedMember = members.find((m) => m.id === selectedMemberId);

  $: trendChartData = {
    labels: selectedMember && selectedMember.measurements
      ? [...selectedMember.measurements].reverse().map((m) => formatDate(m.measuredAt))
      : [],
    datasets: selectedMetrics.map((key) => {
      const metric = availableMetrics.find((m) => m.key === key);
      return {
        label: metric?.label || key,
        data: selectedMember && selectedMember.measurements
          ? [...selectedMember.measurements].reverse().map((m: any) => m[key] || 0)
          : [],
        color: metric?.color
      };
    })
  };

  $: allMembersWeightData = {
    labels: members.length > 0
      ? [...members[0].measurements].reverse().map((m) => formatDate(m.measuredAt))
      : [],
    datasets: members.slice(0, 5).map((member, index) => {
      const colors = [
        'rgba(14, 165, 233, 1)',
        'rgba(249, 115, 22, 1)',
        'rgba(34, 197, 94, 1)',
        'rgba(168, 85, 247, 1)',
        'rgba(234, 179, 8, 1)'
      ];
      return {
        label: member.name,
        data: [...member.measurements].reverse().map((m: any) => m.weightKg || 0),
        color: colors[index % colors.length]
      };
    })
  };
</script>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">复盘看板</h1>
      <p class="text-gray-500 text-sm">数据趋势分析与异常告警管理</p>
    </div>
  </div>

  {#if isLoading}
    <Loading />
  {:else if error}
    <div class="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
  {:else}
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">待处理告警</p>
            <p class="text-3xl font-bold text-red-600">{openAlerts.length}</p>
          </div>
          <span class="text-3xl">🚨</span>
        </div>
      </div>
      <div class="card p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">严重告警</p>
            <p class="text-3xl font-bold text-orange-600">{dangerAlerts.length}</p>
          </div>
          <span class="text-3xl">⚠️</span>
        </div>
      </div>
      <div class="card p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">会员总数</p>
            <p class="text-3xl font-bold text-primary-600">{members.length}</p>
          </div>
          <span class="text-3xl">👥</span>
        </div>
      </div>
      <div class="card p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">已确认</p>
            <p class="text-3xl font-bold text-green-600">{acknowledgedAlerts.length}</p>
          </div>
          <span class="text-3xl">✅</span>
        </div>
      </div>
    </div>

    <div class="flex gap-2 border-b border-gray-200">
      <button
        class={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === 'overview' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        on:click={() => (activeTab = 'overview')}
      >
        异常告警
      </button>
      <button
        class={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === 'trends' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        on:click={() => (activeTab = 'trends')}
      >
        趋势分析
      </button>
      <button
        class={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === 'compare' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        on:click={() => (activeTab = 'compare')}
      >
        会员对比
      </button>
    </div>

    {#if activeTab === 'overview'}
      <div class="space-y-4">
        {#if alerts.length === 0}
          <div class="card">
            <div class="card-body">
              <EmptyState title="暂无告警" description="所有会员指标正常，继续保持" icon="✅" />
            </div>
          </div>
        {:else}
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="card">
              <div class="card-header">
                <h3 class="font-semibold text-gray-900">待处理告警 ({openAlerts.length})</h3>
              </div>
              <div class="card-body">
                {#if openAlerts.length === 0}
                  <EmptyState title="暂无待处理告警" icon="✅" />
                {:else}
                  <div class="space-y-3">
                    {#each openAlerts as alert}
                      <div class="border border-gray-100 rounded-lg p-4">
                        <div class="flex items-start justify-between">
                          <div class="flex items-start gap-3">
                            <span class={`badge ${getAlertLevelColor(alert.level)}`}>
                              {getAlertLevelLabel(alert.level)}
                            </span>
                            <div>
                              <a
                                href={'/members/' + alert.member.id}
                                class="font-medium text-gray-900 hover:text-primary-600"
                              >
                                {alert.member.name}
                              </a>
                              <h4 class="font-medium text-gray-800 mt-1">{alert.title}</h4>
                              {#if alert.description}
                                <p class="text-sm text-gray-600 mt-1">{alert.description}</p>
                              {/if}
                              {#if alert.metric}
                                <p class="text-xs text-gray-500 mt-2">
                                  {alert.metric && alert.oldValue !== null && alert.newValue !== null
                                    ? `${alert.metric}: ${formatNumber(alert.oldValue)} → ${formatNumber(alert.newValue)} (${alert.changePct !== null && alert.changePct > 0 ? '+' : ''}${formatNumber(alert.changePct)}%)`
                                    : ''}
                                </p>
                              {/if}
                              <p class="text-xs text-gray-400 mt-1">{formatDateTime(alert.triggeredAt)}</p>
                            </div>
                          </div>
                          <div class="flex gap-2">
                            {#if alert.status === 'OPEN'}
                              <button
                                class="btn btn-secondary text-xs"
                                on:click={() => handleAlertAction(alert.id, 'acknowledge')}
                              >
                                确认
                              </button>
                              {#if $userStore?.role === 'ADMIN'}
                                <button
                                  class="btn btn-success text-xs"
                                  on:click={() => handleAlertAction(alert.id, 'resolve')}
                                >
                                  解决
                                </button>
                              {/if}
                            {/if}
                          </div>
                        </div>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <h3 class="font-semibold text-gray-900">已处理告警</h3>
              </div>
              <div class="card-body">
                {#if acknowledgedAlerts.length === 0 && alerts.filter(a => a.status === 'RESOLVED').length === 0}
                  <EmptyState title="暂无已处理告警" icon="📋" />
                {:else}
                  <div class="space-y-3">
                    {#each [...acknowledgedAlerts, ...alerts.filter(a => a.status === 'RESOLVED')].slice(0, 10) as alert}
                      <div class="border border-gray-100 rounded-lg p-3">
                        <div class="flex items-start justify-between">
                          <div>
                            <p class="text-sm font-medium text-gray-700">{alert.member.name}</p>
                            <p class="text-sm text-gray-600">{alert.title}</p>
                          </div>
                          <span class={`badge ${getAlertStatusColor(alert.status)}`}>
                            {getAlertStatusLabel(alert.status)}
                          </span>
                        </div>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}

    {#if activeTab === 'trends'}
      <div class="card">
        <div class="card-header flex flex-col sm:flex-row sm:items-center gap-4">
          <div class="flex items-center gap-2">
            <label class="text-sm text-gray-600">会员：</label>
            <select class="select w-48" bind:value={selectedMemberId}>
              <option value="">请选择会员</option>
              {#each members as member}
                <option value={member.id}>{member.name}</option>
              {/each}
            </select>
          </div>
          <DateRangePicker
            bind:startDate
            bind:endDate
            on:change={handleDateRangeChange}
          />
        </div>
        <div class="card-body">
          {#if !selectedMemberId}
            <EmptyState
              title="请选择会员"
              description="选择一个会员查看体测数据趋势"
              icon="📈"
            />
          {:else if !selectedMember || selectedMember.measurements.length < 2}
            <EmptyState
              title="数据不足"
              description="该会员至少需要2次体测记录才能显示趋势"
              icon="📊"
            />
          {:else}
            <div class="space-y-6">
              <div>
                <p class="text-sm text-gray-600 mb-2">显示指标：</p>
                <div class="flex flex-wrap gap-2">
                  {#each availableMetrics as metric}
                    <button
                      class={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                        selectedMetrics.includes(metric.key)
                          ? 'bg-primary-500 text-white border-primary-500'
                          : 'bg-white text-gray-600 border-gray-300 hover:border-primary-400'
                      }`}
                      on:click={() => toggleMetric(metric.key)}
                    >
                      {metric.label}
                    </button>
                  {/each}
                </div>
              </div>
              <LineChart
                data={trendChartData}
                height={350}
                title={selectedMember.name + ' - 体测指标趋势'}
              />
            </div>
          {/if}
        </div>
      </div>
    {/if}

    {#if activeTab === 'compare'}
      <div class="card">
        <div class="card-header">
          <h3 class="font-semibold text-gray-900">会员体重对比</h3>
        </div>
        <div class="card-body">
          {#if members.length < 2}
            <EmptyState
              title="会员数据不足"
              description="需要至少2个会员才能进行对比"
              icon="👥"
            />
          {:else}
            <LineChart
              data={allMembersWeightData}
              height={350}
              title="会员体重变化对比"
              yAxisLabel="体重 (kg)"
            />
          {/if}
        </div>
      </div>
    {/if}
  {/if}
</div>
