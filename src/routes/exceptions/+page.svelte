<script lang="ts">
	import { onMount } from 'svelte';

	let loading = true;
	let error: string | null = null;
	let exceptions: any[] = [];
	let selectedException: any = null;
	let filterStatus = 'ALL';
	let filterType = 'ALL';
	let resolving = false;
	let resolutionText = '';
	let attributionText = '';

	const typeLabels: Record<string, string> = {
		MISSING_DATA: '数据缺失',
		INVALID_FORMAT: '格式错误',
		DUPLICATE: '重复数据',
		BUSINESS_RULE: '业务规则',
		UNKNOWN: '未知错误'
	};

	const statusLabels: Record<string, string> = {
		OPEN: '待处理',
		IN_PROGRESS: '处理中',
		RESOLVED: '已解决',
		IGNORED: '已忽略'
	};

	const statusColors: Record<string, string> = {
		OPEN: 'badge-danger',
		IN_PROGRESS: 'badge-warning',
		RESOLVED: 'badge-success',
		IGNORED: 'badge-secondary'
	};

	onMount(async () => {
		await loadExceptions();
	});

	async function loadExceptions() {
		try {
			const res = await fetch('/api/exceptions');
			exceptions = await res.json();
		} catch (e) {
			error = '加载异常数据失败';
		} finally {
			loading = false;
		}
	}

	$: filteredExceptions = exceptions.filter((ex) => {
		const matchesStatus = filterStatus === 'ALL' || ex.status === filterStatus;
		const matchesType = filterType === 'ALL' || ex.type === filterType;
		return matchesStatus && matchesType;
	});

	function selectException(ex: any) {
		selectedException = ex;
		resolutionText = ex.resolution || '';
		attributionText = ex.attributedTo || '';
	}

	async function updateStatus(newStatus: string) {
		if (!selectedException) return;
		resolving = true;
		try {
			const res = await fetch(`/api/exceptions/${selectedException.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					status: newStatus,
					resolution: resolutionText,
					attributedTo: attributionText
				})
			});
			if (res.ok) {
				const updated = await res.json();
				const idx = exceptions.findIndex((e) => e.id === updated.id);
				if (idx !== -1) {
					exceptions[idx] = updated;
					exceptions = exceptions;
				}
				selectedException = { ...selectedException, ...updated };
			}
		} catch (e) {
			error = '更新失败';
		} finally {
			resolving = false;
		}
	}
</script>

<div class="page-container">
	<div class="page-header">
		<div class="header-title">
			<h2>异常管理</h2>
			<p class="text-secondary text-sm">
				管理数据导入过程中的异常记录，进行异常归因和处理
			</p>
		</div>
		<div class="header-stats">
			<div class="stat-card">
				<div class="stat-value danger">{exceptions.filter((e) => e.status === 'OPEN').length}</div>
				<div class="stat-label">待处理</div>
			</div>
			<div class="stat-card">
				<div class="stat-value warning">{exceptions.filter((e) => e.status === 'IN_PROGRESS').length}</div>
				<div class="stat-label">处理中</div>
			</div>
			<div class="stat-card">
				<div class="stat-value success">{exceptions.filter((e) => e.status === 'RESOLVED').length}</div>
				<div class="stat-label">已解决</div>
			</div>
		</div>
	</div>

	{#if error}
		<div class="alert alert-error">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="12" cy="12" r="10" />
				<line x1="12" y1="8" x2="12" y2="12" />
				<line x1="12" y1="16" x2="12.01" y2="16" />
			</svg>
			{error}
			<button class="btn-sm" on:click={() => (error = null)}>×</button>
		</div>
	{/if}

	<div class="content-grid">
		<div class="panel list-panel">
			<div class="filter-bar">
				<select class="input" bind:value={filterStatus}>
					<option value="ALL">全部状态</option>
					{#each Object.entries(statusLabels) as [value, label]}
						<option value={value}>{label}</option>
					{/each}
				</select>
				<select class="input" bind:value={filterType}>
					<option value="ALL">全部类型</option>
					{#each Object.entries(typeLabels) as [value, label]}
						<option value={value}>{label}</option>
					{/each}
				</select>
				<span class="text-sm text-secondary">共 {filteredExceptions.length} 条</span>
			</div>

			{#if loading}
				<div class="loading-state">
					<div class="spinner"></div>
					<p>加载中...</p>
				</div>
			{:else if filteredExceptions.length === 0}
				<div class="empty-state">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
						<path d="M9 11l3 3L22 4" />
						<path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
					</svg>
					<p>暂无异常记录</p>
				</div>
			{:else}
				<div class="exception-list">
					{#each filteredExceptions as ex}
						<div
							class="exception-item"
							class:selected={selectedException && selectedException.id === ex.id}
							on:click={() => selectException(ex)}
						>
							<div class="exception-header">
								<span class="badge {statusColors[ex.status]}">{statusLabels[ex.status]}</span>
								<span class="exception-type">{typeLabels[ex.type]}</span>
							</div>
							<div class="exception-field">
								<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
								</svg>
								<span>{ex.fieldName || '未知字段'}</span>
							</div>
							<p class="exception-description">{ex.description}</p>
							<div class="exception-meta">
								<span>{(ex.letter && ex.letter.debtorName) || '未知债务人'}</span>
								<span>{new Date(ex.createdAt).toLocaleDateString()}</span>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<div class="panel detail-panel">
			{#if selectedException}
				<div class="detail-header">
					<h3>异常详情</h3>
					<span class="badge {statusColors[selectedException.status]}">
						{statusLabels[selectedException.status]}
					</span>
				</div>

				<div class="detail-content">
					<div class="info-section">
						<h4>基本信息</h4>
						<div class="info-grid">
							<div class="info-item">
								<label>异常类型</label>
								<span class="type-tag">{typeLabels[selectedException.type]}</span>
							</div>
							<div class="info-item">
								<label>关联字段</label>
								<span>{selectedException.fieldName || '未指定'}</span>
							</div>
							<div class="info-item full">
								<label>问题描述</label>
								<p>{selectedException.description}</p>
							</div>
						</div>
					</div>

					{#if selectedException.letter}
						<div class="info-section">
							<h4>关联法务函</h4>
							<div class="letter-preview">
								<div class="letter-header">
									<strong>{selectedException.letter.referenceNumber}</strong>
									<span>{selectedException.letter.debtorName}</span>
								</div>
								<div class="letter-info">
									<span>📱 {selectedException.letter.debtorPhone}</span>
									<span>💰 ¥{selectedException.letter.totalAmount.toLocaleString()}</span>
								</div>
							</div>
						</div>
					{/if}

					<div class="info-section">
						<h4>异常归因</h4>
						<div class="form-group">
							<label>归因原因</label>
							<input
								type="text"
								class="input"
								placeholder="如：数据源问题、导入错误、格式转换失败等"
								bind:value={attributionText}
								disabled={selectedException.status === 'RESOLVED'}
							/>
						</div>
					</div>

					<div class="info-section">
						<h4>处理方案</h4>
						<div class="form-group">
							<label>解决方案</label>
							<textarea
								class="input"
								rows="3"
								placeholder="描述解决方案或处理结果..."
								bind:value={resolutionText}
								disabled={selectedException.status === 'RESOLVED'}
							></textarea>
						</div>
					</div>

					{#if selectedException.status !== 'RESOLVED'}
						<div class="action-buttons">
							<button
								class="btn btn-primary"
								disabled={resolving}
								on:click={() => updateStatus('IN_PROGRESS')}
							>
								标记为处理中
							</button>
							<button
								class="btn btn-success"
								disabled={resolving || !resolutionText}
								on:click={() => updateStatus('RESOLVED')}
							>
								标记为已解决
							</button>
							<button
								class="btn btn-outline"
								disabled={resolving}
								on:click={() => updateStatus('IGNORED')}
							>
								忽略此异常
							</button>
						</div>
					{:else}
						<div class="resolved-banner">
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
								<polyline points="22 4 12 14.01 9 11.01" />
							</svg>
							<div>
								<p><strong>此异常已解决</strong></p>
								<p class="text-sm text-secondary">解决时间：{new Date(selectedException.resolvedAt || '').toLocaleString()}</p>
							</div>
						</div>
					{/if}

					{#if selectedException.resolution}
						<div class="resolution-note">
							<h5>📝 处理记录</h5>
							<p>{selectedException.resolution}</p>
						</div>
					{/if}
				</div>
			{:else}
				<div class="empty-detail">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
						<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2" />
					</svg>
					<p>选择左侧异常查看详情</p>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.page-container {
		max-width: 1400px;
		margin: 0 auto;
	}

	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		margin-bottom: 1.5rem;
	}

	.header-title h2 {
		font-size: 1.5rem;
		font-weight: 600;
		margin-bottom: 0.25rem;
	}

	.header-stats {
		display: flex;
		gap: 1rem;
	}

	.stat-card {
		background: white;
		padding: 1rem 1.5rem;
		border-radius: 0.5rem;
		box-shadow: var(--shadow);
		text-align: center;
		min-width: 80px;
	}

	.stat-value {
		font-size: 1.5rem;
		font-weight: 700;
	}

	.stat-value.danger {
		color: #dc2626;
	}

	.stat-value.warning {
		color: #d97706;
	}

	.stat-value.success {
		color: #16a34a;
	}

	.stat-label {
		font-size: 0.75rem;
		color: var(--text-secondary);
	}

	.alert {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 1rem;
		border-radius: 0.5rem;
		margin-bottom: 1.5rem;
	}

	.alert-error {
		background: #fee2e2;
		color: #991b1b;
	}

	.alert svg {
		width: 20px;
		height: 20px;
		flex-shrink: 0;
	}

	.content-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.5rem;
	}

	.panel {
		background: white;
		border-radius: 0.75rem;
		box-shadow: var(--shadow);
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}

	.filter-bar {
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}

	.filter-bar .input {
		width: auto;
		min-width: 140px;
	}

	.loading-state,
	.empty-state,
	.empty-detail {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 4rem 2rem;
		text-align: center;
		color: var(--text-secondary);
	}

	.spinner {
		width: 40px;
		height: 40px;
		border: 3px solid var(--border);
		border-top-color: var(--primary);
		border-radius: 50%;
		animation: spin 1s linear infinite;
		margin-bottom: 1rem;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.exception-list {
		flex: 1;
		overflow-y: auto;
	}

	.exception-item {
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
		cursor: pointer;
		transition: background 0.15s;
	}

	.exception-item:hover {
		background: #f8fafc;
	}

	.exception-item.selected {
		background: #eff6ff;
		border-left: 3px solid var(--primary);
	}

	.exception-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.5rem;
	}

	.exception-type {
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--primary);
	}

	.exception-field {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.875rem;
		color: var(--text-secondary);
		margin-bottom: 0.25rem;
	}

	.exception-field svg {
		width: 14px;
		height: 14px;
	}

	.exception-description {
		font-size: 0.875rem;
		margin-bottom: 0.5rem;
		color: var(--text-primary);
	}

	.exception-meta {
		display: flex;
		gap: 1rem;
		font-size: 0.75rem;
		color: var(--text-secondary);
	}

	.detail-header {
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.detail-header h3 {
		font-size: 1rem;
		font-weight: 600;
	}

	.detail-content {
		padding: 1.25rem;
		overflow-y: auto;
	}

	.info-section {
		margin-bottom: 1.5rem;
	}

	.info-section h4 {
		font-size: 0.875rem;
		font-weight: 600;
		margin-bottom: 0.75rem;
		color: var(--text-primary);
	}

	.info-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	.info-item.full {
		grid-column: 1 / -1;
	}

	.info-item label {
		display: block;
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--text-secondary);
		margin-bottom: 0.25rem;
	}

	.type-tag {
		display: inline-block;
		padding: 0.25rem 0.5rem;
		background: #eff6ff;
		color: var(--primary);
		border-radius: 0.25rem;
		font-size: 0.875rem;
	}

	.letter-preview {
		background: var(--bg-light);
		padding: 1rem;
		border-radius: 0.5rem;
	}

	.letter-header {
		display: flex;
		justify-content: space-between;
		margin-bottom: 0.5rem;
	}

	.letter-info {
		display: flex;
		gap: 1rem;
		font-size: 0.875rem;
		color: var(--text-secondary);
	}

	.form-group {
		margin-bottom: 1rem;
	}

	.form-group label {
		display: block;
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--text-secondary);
		margin-bottom: 0.375rem;
	}

	textarea.input {
		min-height: 80px;
		resize: vertical;
	}

	.action-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 1.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--border);
	}

	.resolved-banner {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1rem;
		background: #dcfce7;
		color: #166534;
		border-radius: 0.5rem;
		margin-top: 1.5rem;
	}

	.resolved-banner svg {
		width: 24px;
		height: 24px;
		flex-shrink: 0;
	}

	.resolution-note {
		margin-top: 1.5rem;
		padding: 1rem;
		background: var(--bg-light);
		border-radius: 0.5rem;
	}

	.resolution-note h5 {
		font-size: 0.875rem;
		font-weight: 600;
		margin-bottom: 0.5rem;
	}

	.resolution-note p {
		font-size: 0.875rem;
		color: var(--text-secondary);
	}

	@media (max-width: 1024px) {
		.content-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 768px) {
		.page-header {
			flex-direction: column;
			gap: 1rem;
		}

		.header-stats {
			width: 100%;
			justify-content: space-between;
		}

		.stat-card {
			flex: 1;
			padding: 0.75rem 1rem;
		}

		.filter-bar {
			flex-wrap: wrap;
		}

		.filter-bar .input {
			flex: 1;
			min-width: 120px;
		}

		.info-grid {
			grid-template-columns: 1fr;
		}

		.action-buttons {
			flex-direction: column;
		}

		.action-buttons .btn {
			width: 100%;
		}
	}
</style>
