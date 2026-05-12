<script lang="ts">
	import { onMount } from 'svelte';

	let loading = true;
	let logs: any[] = [];
	let filterAction = 'ALL';
	let filterEntity = 'ALL';
	let searchQuery = '';

	const actionLabels: Record<string, string> = {
		IMPORT_BATCH: '导入批次',
		UPDATE_STATUS: '更新状态',
		RESOLVE_EXCEPTION: '解决异常',
		UPDATE_LETTER: '更新函件',
		BATCH_OPERATION: '批量操作',
		USER_LOGIN: '用户登录'
	};

	onMount(async () => {
		await loadLogs();
	});

	async function loadLogs() {
		try {
			const res = await fetch('/api/audit-logs');
			logs = await res.json();
		} finally {
			loading = false;
		}
	}

	$: filteredLogs = logs.filter((log) => {
		const matchesAction = filterAction === 'ALL' || log.action === filterAction;
		const matchesEntity = filterEntity === 'ALL' || log.entityType === filterEntity;
		const matchesSearch =
			searchQuery === '' ||
			((log.oldValues && log.oldValues.toLowerCase().includes(searchQuery.toLowerCase())) ||
				(log.newValues && log.newValues.toLowerCase().includes(searchQuery.toLowerCase())));
		return matchesAction && matchesEntity && matchesSearch;
	});

	function formatJson(jsonStr: string | null) {
		if (!jsonStr) return '-';
		try {
			const obj = JSON.parse(jsonStr);
			return Object.entries(obj)
				.map(([k, v]) => `${k}: ${v}`)
				.join(' | ');
		} catch {
			return jsonStr;
		}
	}
</script>

<div class="page-container">
	<div class="page-header">
		<div class="header-title">
			<h2>审计日志</h2>
			<p class="text-secondary text-sm">
				记录所有系统操作，确保操作可追溯
			</p>
		</div>
		<div class="total-count">
			共 {logs.length} 条记录
		</div>
	</div>

	<div class="panel">
		<div class="filter-bar">
			<input
				type="text"
				class="input"
				placeholder="搜索操作内容..."
				bind:value={searchQuery}
			/>
			<select class="input" bind:value={filterAction}>
				<option value="ALL">全部操作</option>
				{#each Object.entries(actionLabels) as [value, label]}
					<option value={value}>{label}</option>
				{/each}
			</select>
			<select class="input" bind:value={filterEntity}>
				<option value="ALL">全部实体</option>
				<option value="ImportBatch">批次</option>
				<option value="LegalLetter">法务函</option>
				<option value="Exception">异常</option>
			</select>
		</div>

		{#if loading}
			<div class="loading-state">
				<div class="spinner"></div>
				<p>加载中...</p>
			</div>
		{:else if filteredLogs.length === 0}
			<div class="empty-state">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
					<path d="M9 11l3 3L22 4" />
					<path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
				</svg>
				<p>暂无日志记录</p>
			</div>
		{:else}
			<div class="log-table-container">
				<table class="log-table">
					<thead>
						<tr>
							<th>时间</th>
							<th>操作</th>
							<th>实体类型</th>
							<th>变更内容</th>
							<th>操作人</th>
							<th>IP地址</th>
						</tr>
					</thead>
					<tbody>
						{#each filteredLogs as log}
							<tr>
								<td class="time-cell">
									<div class="time-date">{new Date(log.createdAt).toLocaleDateString()}</div>
									<div class="time-time">{new Date(log.createdAt).toLocaleTimeString()}</div>
								</td>
								<td>
									<span class="badge badge-primary">
										{actionLabels[log.action] || log.action}
									</span>
								</td>
								<td>
									<span class="entity-type">{log.entityType}</span>
								</td>
								<td class="change-cell">
									{#if log.oldValues}
										<div class="change-line old">
											<span class="change-label">旧值:</span>
											<span class="change-text">{formatJson(log.oldValues)}</span>
										</div>
									{/if}
									{#if log.newValues}
										<div class="change-line new">
											<span class="change-label">新值:</span>
											<span class="change-text">{formatJson(log.newValues)}</span>
										</div>
									{/if}
								</td>
								<td>{(log.performedBy && log.performedBy.name) || '系统'}</td>
								<td class="ip-cell">{log.ipAddress || '-'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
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
		align-items: center;
		margin-bottom: 1.5rem;
	}

	.header-title h2 {
		font-size: 1.5rem;
		font-weight: 600;
		margin-bottom: 0.25rem;
	}

	.total-count {
		font-size: 0.875rem;
		color: var(--text-secondary);
		padding: 0.5rem 1rem;
		background: var(--bg-light);
		border-radius: 0.5rem;
	}

	.panel {
		background: white;
		border-radius: 0.75rem;
		box-shadow: var(--shadow);
		overflow: hidden;
	}

	.filter-bar {
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}

	.filter-bar .input {
		flex: 1;
	}

	.filter-bar select.input {
		flex: none;
		min-width: 140px;
	}

	.loading-state,
	.empty-state {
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

	.log-table-container {
		overflow-x: auto;
	}

	.log-table {
		width: 100%;
		border-collapse: collapse;
	}

	.log-table th {
		background: var(--bg-light);
		padding: 0.75rem 1rem;
		text-align: left;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-secondary);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		position: sticky;
		top: 0;
	}

	.log-table td {
		padding: 1rem;
		border-bottom: 1px solid var(--border);
		vertical-align: top;
		font-size: 0.875rem;
	}

	.log-table tbody tr:hover {
		background: #f8fafc;
	}

	.time-cell {
		white-space: nowrap;
	}

	.time-date {
		font-weight: 500;
	}

	.time-time {
		font-size: 0.75rem;
		color: var(--text-secondary);
	}

	.entity-type {
		font-family: monospace;
		font-size: 0.75rem;
		color: var(--text-secondary);
		background: var(--bg-light);
		padding: 0.25rem 0.5rem;
		border-radius: 0.25rem;
	}

	.change-cell {
		min-width: 300px;
	}

	.change-line {
		margin-bottom: 0.25rem;
		font-size: 0.8125rem;
	}

	.change-line:last-child {
		margin-bottom: 0;
	}

	.change-label {
		font-weight: 600;
		margin-right: 0.5rem;
	}

	.change-line.old .change-label {
		color: #dc2626;
	}

	.change-line.new .change-label {
		color: #16a34a;
	}

	.change-text {
		color: var(--text-secondary);
		font-family: monospace;
		font-size: 0.75rem;
	}

	.ip-cell {
		font-family: monospace;
		color: var(--text-secondary);
		font-size: 0.75rem;
	}

	@media (max-width: 768px) {
		.page-header {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.75rem;
		}

		.filter-bar {
			flex-wrap: wrap;
		}

		.filter-bar .input {
			min-width: 100%;
		}

		.filter-bar select.input {
			flex: 1;
			min-width: auto;
		}
	}
</style>
