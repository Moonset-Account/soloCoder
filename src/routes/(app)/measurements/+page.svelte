<script lang="ts">
  import { onMount } from 'svelte';
  import { toastStore } from '$lib/stores/toast';
  import Loading from '$lib/components/Loading.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import DateRangePicker from '$lib/components/DateRangePicker.svelte';
  import {
    formatNumber,
    formatDateTime,
    getBMIStatus,
    getMetricLabel,
    getMetricUnit
  } from '$lib/utils';
  import type { Measurement, Member, User } from '@prisma/client';

  let measurements: (Measurement & {
    member: { id: string; name: string };
    user: { id: string; name: string };
  })[] = [];
  let allMeasurements = measurements;
  let members: (Member & { _count: any })[] = [];
  let isLoading = true;
  let error = '';
  let selectedMemberId = '';
  let startDate = '';
  let endDate = '';

  async function fetchMeasurements() {
    isLoading = true;
    error = '';

    try {
      let url = '/api/measurements';
      const params = new URLSearchParams();
      if (selectedMemberId) params.append('memberId', selectedMemberId);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      const queryString = params.toString();
      if (queryString) url += '?' + queryString;

      const response = await fetch(url);
      if (response.ok) {
        allMeasurements = await response.json();
        measurements = allMeasurements;
      } else {
        error = '获取体测数据失败';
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

  function handleDateRangeChange(e: CustomEvent<{ startDate: string; endDate: string }>) {
    startDate = e.detail.startDate;
    endDate = e.detail.endDate;
    fetchMeasurements();
  }

  function handleMemberChange(e: Event) {
    const target = e.target as HTMLSelectElement;
    selectedMemberId = target.value;
    fetchMeasurements();
  }

  onMount(() => {
    fetchMeasurements();
    fetchMembers();
  });
</script>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">体测数据</h1>
      <p class="text-gray-500 text-sm">查看所有会员的体测历史记录</p>
    </div>
  </div>

  <div class="card">
    <div class="card-header flex flex-col sm:flex-row sm:items-center gap-4">
      <div class="flex items-center gap-2">
        <label class="text-sm text-gray-600">会员：</label>
        <select class="select w-auto" on:change={handleMemberChange}>
          <option value="">全部会员</option>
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
      {#if isLoading}
        <Loading />
      {:else if error}
        <div class="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
      {:else if measurements.length === 0}
        <EmptyState title="暂无体测数据" description="请先录入体测数据" icon="📊" />
      {:else}
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>会员</th>
                <th>录入时间</th>
                <th>录入人</th>
                <th>身高</th>
                <th>体重</th>
                <th>体脂率</th>
                <th>肌肉</th>
                <th>BMI</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {#each measurements as measurement}
                <tr>
                  <td>
                    <a
                      href={'/members/' + measurement.member.id}
                      class="text-primary-600 hover:text-primary-800"
                    >
                      {measurement.member.name}
                    </a>
                  </td>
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
                    <a
                      href={'/members/' + measurement.member.id}
                      class="text-primary-600 hover:text-primary-800 text-sm"
                    >
                      查看详情
                    </a>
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
