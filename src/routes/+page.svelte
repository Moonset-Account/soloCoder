<script lang="ts">
	import { onMount } from 'svelte';
	import { formatCurrency } from '$lib/utils/format';
	import { alertTypeLabels } from '$lib/types';

	let loading = true;
	let stats: any = null;
	let alerts: any[] = [];

	async function loadData() {
		try {
			const [statsRes, alertsRes] = await Promise.all([
				fetch('/api/stats'),
				fetch('/api/alerts?unresolved=true')
			]);
			stats = await statsRes.json();
			alerts = await alertsRes.json();
		} catch (e) {
			console.error('加载数据失败:', e);
		} finally {
			loading = false;
		}
	}

	async function resolveAlert(id: string) {
		try {
			await fetch('/api/alerts', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id, isResolved: true })
			});
			alerts = alerts.filter(a => a.id !== id);
			if (stats) {
				stats.alerts.count--;
			}
		} catch (e) {
			console.error('处理提醒失败:', e);
		}
	}

	onMount(() => {
		loadData();
	});
</script>

<div class="page-header">
	<h1 class="page-title">仪表盘</h1>
	<p class="page-subtitle">查看工作室的财务和运营概览</p>
</div>

{#if loading}
	<div class="loading">
		<div class="loading-spinner"></div>
	</div>
{:else if stats}
	<div class="stats-grid">
		<div class="stat-card">
			<div class="stat-label">总应收金额</div>
			<div class="stat-value">{formatCurrency(stats.financial.totalReceivable)}</div>
		</div>
		<div class="stat-card">
			<div class="stat-label">已收金额</div>
			<div class="stat-value">{formatCurrency(stats.financial.totalReceived)}</div>
		</div>
		<div class="stat-card">
			<div class="stat-label">待收金额</div>
			<div class="stat-value stat-warning">{formatCurrency(stats.financial.pendingAmount)}</div>
		</div>
		<div class="stat-card">
			<div class="stat-label">收款率</div>
			<div class="stat-value stat-success">{stats.financial.collectionRate}%</div>
		</div>
		<div class="stat-card">
			<div class="stat-label">总成本</div>
			<div class="stat-value">{formatCurrency(stats.financial.totalCost)}</div>
		</div>
		<div class="stat-card">
			<div class="stat-label">毛利润</div>
			<div class="stat-value" class:stat-success={stats.financial.grossProfit >= 0} class:stat-error={stats.financial.grossProfit < 0}>
				{formatCurrency(stats.financial.grossProfit)}
			</div>
		</div>
	</div>

	{#if alerts.length > 0}
		<div class="card" style="margin-bottom: 1.5rem;">
			<div class="card-header">
				<span class="card-title">⚠️ 待处理提醒 ({alerts.length})</span>
			</div>
			<div class="card-body" style="padding-bottom: 0.75rem;">
				{#each alerts as alert}
					<div class="alert-badge alert-{alert.severity}" style="justify-content: space-between;">
						<span>
							<strong>{alertTypeLabels[alert.type as keyof typeof alertTypeLabels] || alert.type}:</strong>
							{alert.title}
							{#if alert.description}
								— {alert.description}
							{/if}
						</span>
						<button class="btn btn-sm btn-secondary" on:click={() => resolveAlert(alert.id)}>
							标记已读
						</button>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<div class="card" style="margin-bottom: 1.5rem;">
		<div class="card-header">
			<span class="card-title">📊 近6个月收支趋势</span>
		</div>
		<div class="card-body">
			<div class="chart-container">
				{#each stats.monthly as month}
					<div class="chart-bar-group">
						<div class="chart-bars">
							<div 
								class="chart-bar receivable" 
								style="height: {month.receivable / Math.max(...stats.monthly.map((m: any) => Math.max(m.receivable, m.received))) * 200}px;"
								title="应收: {formatCurrency(month.receivable)}"
							></div>
							<div 
								class="chart-bar received" 
								style="height: {month.received / Math.max(...stats.monthly.map((m: any) => Math.max(m.receivable, m.received))) * 200}px;"
								title="已收: {formatCurrency(month.received)}"
							></div>
						</div>
						<div class="chart-label">{month.month.slice(-2)}月</div>
					</div>
				{/each}
			</div>
			<div class="chart-legend">
				<div class="legend-item">
					<div class="legend-color" style="background: var(--primary);"></div>
					<span>应收金额</span>
				</div>
				<div class="legend-item">
					<div class="legend-color" style="background: var(--success);"></div>
					<span>已收金额</span>
				</div>
			</div>
		</div>
	</div>

	<div class="card">
		<div class="card-header">
			<span class="card-title">🎬 项目概览</span>
		</div>
		<div class="card-body">
			<div class="stats-grid project-stats">
				<div class="stat-card stat-mini">
					<div class="stat-label">总项目数</div>
					<div class="stat-value">{stats.projects.total}</div>
				</div>
				<div class="stat-card stat-mini">
					<div class="stat-label">进行中</div>
					<div class="stat-value stat-primary">{stats.projects.inProgress}</div>
				</div>
				<div class="stat-card stat-mini">
					<div class="stat-label">审核中</div>
					<div class="stat-value stat-warning">{stats.projects.review}</div>
				</div>
				<div class="stat-card stat-mini">
					<div class="stat-label">已完成</div>
					<div class="stat-value stat-success">{stats.projects.completed}</div>
				</div>
			</div>
		</div>
	</div>
{:else}
	<div class="empty-state">
		<div class="empty-icon">❌</div>
		<div class="empty-title">加载失败</div>
		<div class="empty-desc">无法加载数据，请稍后重试</div>
	</div>
{/if}
