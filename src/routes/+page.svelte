<script lang="ts">
	import { onMount, tick } from 'svelte';

	let loading = true;
	let error: string | null = null;
	let batches: any[] = [];
	let letters: any[] = [];
	let selectedIds = new Set<string>();
	let editingLetter: any = null;
	let searchQuery = '';
	let filterStatus = 'ALL';
	let showBatchSelect = false;
	let selectedBatch: any = null;

	const statusLabels: Record<string, string> = {
		IMPORTED: '已导入',
		VALIDATING: '校验中',
		PENDING: '待审核',
		APPROVED: '已通过',
		REJECTED: '已拒绝',
		PRINTED: '已打印',
		ARCHIVED: '已归档'
	};

	const statusColors: Record<string, string> = {
		IMPORTED: 'badge-secondary',
		VALIDATING: 'badge-warning',
		PENDING: 'badge-info',
		APPROVED: 'badge-success',
		REJECTED: 'badge-danger',
		PRINTED: 'badge-primary',
		ARCHIVED: 'badge-secondary'
	};

	onMount(async () => {
		await loadBatches();
	});

	async function loadBatches() {
		try {
			const res = await fetch('/api/batches');
			batches = await res.json();
			if (batches.length > 0) {
				selectedBatch = batches[0];
				await loadLetters(batches[0].id);
			} else {
				loading = false;
			}
		} catch (e) {
			error = '加载数据失败';
			loading = false;
		}
	}

	async function loadLetters(batchId: string) {
		loading = true;
		try {
			const res = await fetch(`/api/batches/${batchId}/letters`);
			letters = await res.json();
			selectedIds.clear();
		} catch (e) {
			error = '加载函件数据失败';
		} finally {
			loading = false;
		}
		showBatchSelect = false;
	}

	$: filteredLetters = letters.filter((l) => {
		const matchesSearch =
			searchQuery === '' ||
			l.debtorName.includes(searchQuery) ||
			l.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
			l.debtorPhone.includes(searchQuery);
		const matchesStatus = filterStatus === 'ALL' || l.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	function toggleSelect(id: string) {
		if (selectedIds.has(id)) {
			selectedIds.delete(id);
		} else {
			selectedIds.add(id);
		}
		selectedIds = new Set(selectedIds);
	}

	function selectAll() {
		if (selectedIds.size === filteredLetters.length) {
			selectedIds.clear();
		} else {
			filteredLetters.forEach((l) => selectedIds.add(l.id));
		}
		selectedIds = new Set(selectedIds);
	}

	function startEdit(letter: any) {
		let originalData = {};
		if (letter.originalData) {
			try {
				originalData = JSON.parse(letter.originalData);
			} catch (e) {
				originalData = {};
			}
		}
		editingLetter = { ...letter, originalData };
	}

	function cancelEdit() {
		editingLetter = null;
	}

	async function saveEdit() {
		if (!editingLetter) return;
		try {
			const res = await fetch(`/api/letters/${editingLetter.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(editingLetter)
			});
			if (res.ok) {
				const updated = await res.json();
				const idx = letters.findIndex((l) => l.id === updated.id);
				if (idx !== -1) {
					letters[idx] = updated;
					letters = letters;
				}
				editingLetter = null;
			}
		} catch (e) {
			error = '保存失败';
		}
	}

	async function batchUpdateStatus(newStatus: string) {
		if (selectedIds.size === 0) return;
		try {
			await fetch('/api/letters/batch-status', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ ids: Array.from(selectedIds), status: newStatus })
			});
			selectedIds.forEach((id) => {
				const letter = letters.find((l) => l.id === id);
				if (letter) letter.status = newStatus;
			});
			letters = letters;
			selectedIds.clear();
			selectedIds = new Set(selectedIds);
		} catch (e) {
			error = '批量更新失败';
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey) {
			if (e.key === 'a') {
				e.preventDefault();
				selectAll();
			} else if (e.key === 's') {
				e.preventDefault();
				saveEdit();
			}
		} else if (e.key === 'Escape') {
			cancelEdit();
		}
	}

	onMount(() => {
		window.addEventListener('keydown', handleKeydown);
		return () => window.removeEventListener('keydown', handleKeydown);
	});
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="page-container">
	<div class="page-header">
		<div class="header-title">
			<h2>批量导入/清洗/校对</h2>
			<p class="text-secondary text-sm">
				双栏对照核对数据，支持批量编辑和键盘快捷操作
			</p>
		</div>
		<div class="header-actions">
			<button class="btn btn-outline" onclick="document.getElementById('fileInput').click()">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
					<polyline points="17 8 12 3 7 8" />
					<line x1="12" y1="3" x2="12" y2="15" />
				</svg>
				导入文件
			</button>
			<input type="file" id="fileInput" style="display: none" accept=".xlsx,.xls,.csv" />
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

	{#if loading}
		<div class="loading-state">
			<div class="spinner"></div>
			<p>加载中...</p>
		</div>
	{:else}
		<div class="content-grid">
			<div class="panel list-panel">
				<div class="panel-header">
					<div class="batch-selector">
						<button class="btn btn-outline btn-sm" on:click={() => (showBatchSelect = !showBatchSelect)}>
							{selectedBatch && selectedBatch.batchNumber || '选择批次'}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<polyline points="6 9 12 15 18 9" />
							</svg>
						</button>
						{#if showBatchSelect}
							<div class="dropdown-menu">
								{#each batches as batch}
									<button class="dropdown-item" on:click={() => loadLetters(batch.id)}>
										<div class="font-medium">{batch.batchNumber}</div>
										<div class="text-xs text-secondary">
											{batch.fileName} · {batch.totalCount} 条
										</div>
									</button>
								{/each}
							</div>
						{/if}
					</div>
					<div class="stats-bar">
						<span class="text-sm">共 <strong>{filteredLetters.length}</strong> 条记录</span>
						{#if selectedIds.size > 0}
							<span class="text-sm text-primary">已选 <strong>{selectedIds.size}</strong> 条</span>
						{/if}
					</div>
				</div>

				<div class="filter-bar">
					<input
						type="text"
						class="input"
						placeholder="搜索债务人、编号、电话..."
						bind:value={searchQuery}
					/>
					<select class="input" bind:value={filterStatus}>
						<option value="ALL">全部状态</option>
						{#each Object.entries(statusLabels) as [value, label]}
							<option value={value}>{label}</option>
						{/each}
					</select>
				</div>

				{#if selectedIds.size > 0}
					<div class="batch-actions">
						<span>批量操作：</span>
						<button class="btn btn-success btn-sm" on:click={() => batchUpdateStatus('PENDING')}>
							提交审核
						</button>
						<button class="btn btn-primary btn-sm" on:click={() => batchUpdateStatus('APPROVED')}>
							审核通过
						</button>
						<button class="btn btn-danger btn-sm" on:click={() => batchUpdateStatus('REJECTED')}>
							拒绝
						</button>
					</div>
				{/if}

				{#if filteredLetters.length === 0}
					<div class="empty-state">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
							<path d="M9 11l3 3L22 4" />
							<path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
						</svg>
						<p>暂无数据</p>
					</div>
				{:else}
					<div class="letter-list">
						<div class="list-header">
							<label class="checkbox-wrapper">
								<input
									type="checkbox"
									checked={selectedIds.size === filteredLetters.length && filteredLetters.length > 0}
									on:change={selectAll}
								/>
								<span></span>
							</label>
							<span class="col-ref">编号</span>
							<span class="col-name">债务人</span>
							<span class="col-amount">金额</span>
							<span class="col-status">状态</span>
						</div>
						{#each filteredLetters as letter}
							<div
								class="list-item"
								class:selected={selectedIds.has(letter.id)}
								class:editing={editingLetter && editingLetter.id === letter.id}
								on:click={() => startEdit(letter)}
							>
								<label class="checkbox-wrapper" on:click|stopPropagation={() => toggleSelect(letter.id)}>
									<input
										type="checkbox"
										checked={selectedIds.has(letter.id)}
										on:change={() => {}}
									/>
									<span></span>
								</label>
								<span class="col-ref">{letter.referenceNumber}</span>
								<span class="col-name">{letter.debtorName}</span>
								<span class="col-amount">¥{letter.totalAmount.toLocaleString()}</span>
								<span class="col-status">
									<span class="badge {statusColors[letter.status]}">
										{statusLabels[letter.status]}
									</span>
								</span>
							</div>
						{/each}
					</div>
				{/if}

				<div class="keyboard-hints">
					<kbd>Ctrl</kbd> + <kbd>A</kbd> 全选
					<kbd>Ctrl</kbd> + <kbd>S</kbd> 保存
					<kbd>Esc</kbd> 取消
				</div>
			</div>

			<div class="panel detail-panel">
				{#if editingLetter}
					<div class="detail-header">
						<h3>编辑校对</h3>
						<div class="detail-actions">
							<button class="btn btn-outline btn-sm" on:click={cancelEdit}>
								取消
							</button>
							<button class="btn btn-primary btn-sm" on:click={saveEdit}>
								保存
							</button>
						</div>
					</div>

					<div class="two-column-compare">
						<div class="column original">
							<h4>原始数据</h4>
							<div class="form-group">
								<label>姓名</label>
								<div class="field-value">{(editingLetter.originalData && editingLetter.originalData.debtorName) || editingLetter.debtorName}</div>
							</div>
							<div class="form-group">
								<label>身份证号</label>
								<div class="field-value">{(editingLetter.originalData && editingLetter.originalData.debtorIdCard) || editingLetter.debtorIdCard}</div>
							</div>
							<div class="form-group">
								<label>电话</label>
								<div class="field-value">{(editingLetter.originalData && editingLetter.originalData.debtorPhone) || editingLetter.debtorPhone}</div>
							</div>
							<div class="form-group">
								<label>地址</label>
								<div class="field-value">{(editingLetter.originalData && editingLetter.originalData.debtorAddress) || editingLetter.debtorAddress}</div>
							</div>
						</div>

						<div class="column current">
							<h4>当前数据 (可编辑)</h4>
							<div class="form-group">
								<label>姓名</label>
								<input type="text" class="input" bind:value={editingLetter.debtorName} />
							</div>
							<div class="form-group">
								<label>身份证号</label>
								<input type="text" class="input" bind:value={editingLetter.debtorIdCard} />
							</div>
							<div class="form-group">
								<label>电话</label>
								<input type="text" class="input" bind:value={editingLetter.debtorPhone} />
							</div>
							<div class="form-group">
								<label>地址</label>
								<input type="text" class="input" bind:value={editingLetter.debtorAddress} />
							</div>
						</div>
					</div>

					<div class="detail-section">
						<h4>债务信息</h4>
						<div class="form-grid">
							<div class="form-group">
								<label>贷款金额</label>
								<input type="number" class="input" bind:value={editingLetter.loanAmount} />
							</div>
							<div class="form-group">
								<label>逾期天数</label>
								<input type="number" class="input" bind:value={editingLetter.overdueDays} />
							</div>
							<div class="form-group">
								<label>利息</label>
								<input type="number" class="input" bind:value={editingLetter.interestAmount} />
							</div>
							<div class="form-group">
								<label>总额</label>
								<input type="number" class="input" bind:value={editingLetter.totalAmount} />
							</div>
						</div>
					</div>

					<div class="detail-section">
						<h4>其他信息</h4>
						<div class="form-grid">
							<div class="form-group">
								<label>合同编号</label>
								<input type="text" class="input" bind:value={editingLetter.loanContractNo} />
							</div>
							<div class="form-group">
								<label>律所</label>
								<input type="text" class="input" bind:value={editingLetter.lawFirm} />
							</div>
							<div class="form-group">
								<label>律师</label>
								<input type="text" class="input" bind:value={editingLetter.lawyerName} />
							</div>
							<div class="form-group">
								<label>状态</label>
								<select class="input" bind:value={editingLetter.status}>
									{#each Object.entries(statusLabels) as [value, label]}
										<option value={value}>{label}</option>
									{/each}
								</select>
							</div>
						</div>
					</div>
				{:else}
					<div class="empty-detail">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
							<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
							<polyline points="14 2 14 8 20 8" />
						</svg>
						<p>点击左侧列表项查看和编辑数据</p>
						<p class="text-sm text-secondary">支持双栏对照原始数据和当前数据</p>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.page-container {
		max-width: 1600px;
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

	.header-actions {
		display: flex;
		gap: 0.75rem;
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

	.panel-header {
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.batch-selector {
		position: relative;
	}

	.batch-selector .btn {
		gap: 0.5rem;
	}

	.batch-selector svg {
		width: 16px;
		height: 16px;
	}

	.dropdown-menu {
		position: absolute;
		top: 100%;
		left: 0;
		margin-top: 0.5rem;
		background: white;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		box-shadow: var(--shadow-lg);
		z-index: 10;
		min-width: 250px;
	}

	.dropdown-item {
		width: 100%;
		text-align: left;
		padding: 0.75rem 1rem;
		border: none;
		background: none;
		cursor: pointer;
	}

	.dropdown-item:hover {
		background: var(--bg-light);
	}

	.stats-bar {
		display: flex;
		gap: 1rem;
	}

	.filter-bar {
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
		display: flex;
		gap: 0.75rem;
	}

	.filter-bar .input {
		flex: 1;
	}

	.batch-actions {
		padding: 0.75rem 1.25rem;
		background: #eff6ff;
		border-bottom: 1px solid var(--border);
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.letter-list {
		flex: 1;
		overflow-y: auto;
	}

	.list-header {
		display: grid;
		grid-template-columns: auto 100px 1fr 120px 100px;
		gap: 0.75rem;
		padding: 0.75rem 1.25rem;
		background: var(--bg-light);
		font-weight: 500;
		font-size: 0.75rem;
		color: var(--text-secondary);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		position: sticky;
		top: 0;
	}

	.list-item {
		display: grid;
		grid-template-columns: auto 100px 1fr 120px 100px;
		gap: 0.75rem;
		padding: 0.875rem 1.25rem;
		align-items: center;
		border-bottom: 1px solid var(--border);
		cursor: pointer;
		transition: background 0.15s;
	}

	.list-item:hover {
		background: #f8fafc;
	}

	.list-item.selected {
		background: #eff6ff;
	}

	.list-item.editing {
		background: #dbeafe;
		border-left: 3px solid var(--primary);
	}

	.col-ref {
		font-family: monospace;
		font-size: 0.8125rem;
	}

	.col-amount {
		font-weight: 500;
	}

	.checkbox-wrapper {
		position: relative;
		cursor: pointer;
	}

	.checkbox-wrapper input {
		position: absolute;
		opacity: 0;
	}

	.checkbox-wrapper span {
		display: block;
		width: 18px;
		height: 18px;
		border: 2px solid var(--border);
		border-radius: 4px;
		transition: all 0.15s;
	}

	.checkbox-wrapper input:checked + span {
		background: var(--primary);
		border-color: var(--primary);
	}

	.checkbox-wrapper input:checked + span::after {
		content: '';
		position: absolute;
		left: 6px;
		top: 2px;
		width: 5px;
		height: 10px;
		border: solid white;
		border-width: 0 2px 2px 0;
		transform: rotate(45deg);
	}

	.keyboard-hints {
		padding: 0.75rem 1.25rem;
		border-top: 1px solid var(--border);
		display: flex;
		gap: 1rem;
		font-size: 0.75rem;
		color: var(--text-secondary);
	}

	kbd {
		display: inline-block;
		padding: 0.125rem 0.375rem;
		background: var(--bg-light);
		border: 1px solid var(--border);
		border-radius: 4px;
		font-family: monospace;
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

	.detail-actions {
		display: flex;
		gap: 0.5rem;
	}

	.two-column-compare {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1px;
		background: var(--border);
		border-bottom: 1px solid var(--border);
	}

	.column {
		padding: 1.25rem;
		background: white;
	}

	.column.original {
		background: #f8fafc;
	}

	.column h4 {
		font-size: 0.875rem;
		font-weight: 600;
		margin-bottom: 1rem;
		color: var(--text-secondary);
	}

	.column.original h4 {
		color: #94a3b8;
	}

	.field-value {
		padding: 0.625rem 0.875rem;
		background: white;
		border: 1px solid var(--border);
		border-radius: 0.375rem;
		min-height: 38px;
		display: flex;
		align-items: center;
		color: #64748b;
	}

	.detail-section {
		padding: 1.25rem;
		border-bottom: 1px solid var(--border);
	}

	.detail-section h4 {
		font-size: 0.875rem;
		font-weight: 600;
		margin-bottom: 1rem;
		color: var(--text-primary);
	}

	.form-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	.form-group {
		margin-bottom: 1rem;
	}

	.form-group:last-child {
		margin-bottom: 0;
	}

	.form-group label {
		display: block;
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--text-secondary);
		margin-bottom: 0.375rem;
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

		.two-column-compare {
			grid-template-columns: 1fr;
		}

		.form-grid {
			grid-template-columns: 1fr;
		}

		.keyboard-hints {
			flex-wrap: wrap;
		}
	}
</style>
