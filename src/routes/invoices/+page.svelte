<script lang="ts">
	import { onMount } from 'svelte';
	import { formatCurrency, formatDate } from '$lib/utils/format';
	import { invoiceStatusLabels, paymentMethodLabels, type PaymentMethod } from '$lib/types';

	let loading = true;
	let invoices: any[] = [];
	let clients: any[] = [];
	let statusFilter = 'all';
	let clientFilter = 'all';
	let showCreateModal = false;
	let showPaymentModal = false;
	let selectedInvoice: any = null;
	let selectedIds: string[] = [];
	let showBatchPayment = false;

	let newInvoice = {
		clientId: '',
		projectId: '',
		amount: '',
		discountAmount: '0',
		dueDate: '',
		note: ''
	};

	let newPayment = {
		amount: '',
		paymentMethod: 'transfer' as PaymentMethod,
		payer: '',
		note: ''
	};

	async function loadData() {
		try {
			const params = new URLSearchParams();
			if (statusFilter !== 'all') params.set('status', statusFilter);
			if (clientFilter !== 'all') params.set('clientId', clientFilter);

			const [invoicesRes, clientsRes] = await Promise.all([
				fetch(`/api/invoices?${params}`),
				fetch('/api/clients')
			]);
			invoices = await invoicesRes.json();
			clients = await clientsRes.json();
		} catch (e) {
			console.error('加载数据失败:', e);
		} finally {
			loading = false;
		}
	}

	async function createInvoice() {
		try {
			const res = await fetch('/api/invoices', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					...newInvoice,
					type: 'charge',
					status: 'pending'
				})
			});
			if (res.ok) {
				showCreateModal = false;
				resetNewInvoice();
				loadData();
			}
		} catch (e) {
			console.error('创建账单失败:', e);
		}
	}

	async function registerPayment() {
		if (!selectedInvoice) return;
		try {
			const res = await fetch(`/api/invoices/${selectedInvoice.id}/pay`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(newPayment)
			});
			if (res.ok) {
				showPaymentModal = false;
				resetNewPayment();
				loadData();
			}
		} catch (e) {
			console.error('登记收款失败:', e);
		}
	}

	function openPaymentModal(invoice: any) {
		selectedInvoice = invoice;
		newPayment.payer = invoice.client?.name || '';
		showPaymentModal = true;
	}

	function toggleSelect(id: string) {
		if (selectedIds.includes(id)) {
			selectedIds = selectedIds.filter(i => i !== id);
		} else {
			selectedIds = [...selectedIds, id];
		}
	}

	function selectAll() {
		if (selectedIds.length === invoices.filter(i => i.status !== 'paid').length) {
			selectedIds = [];
		} else {
			selectedIds = invoices.filter(i => i.status !== 'paid').map(i => i.id);
		}
	}

	$: totalSelectedAmount = selectedIds.reduce((sum, id) => {
		const inv = invoices.find(i => i.id === id);
		if (!inv) return sum;
		return sum + (parseFloat(inv.amount.toString()) - parseFloat(inv.discountAmount.toString()) - parseFloat(inv.paidAmount.toString()));
	}, 0);

	function resetNewInvoice() {
		newInvoice = {
			clientId: '',
			projectId: '',
			amount: '',
			discountAmount: '0',
			dueDate: '',
			note: ''
		};
	}

	function resetNewPayment() {
		newPayment = {
			amount: '',
			paymentMethod: 'transfer',
			payer: '',
			note: ''
		};
		selectedInvoice = null;
	}

	onMount(() => {
		loadData();
	});

	$: if (statusFilter || clientFilter) {
		loadData();
	}
</script>

<div class="page-header">
	<h1 class="page-title">账单管理</h1>
	<p class="page-subtitle">管理所有账单、登记收款和核销确认</p>
</div>

<div class="filters">
	<div class="filter-group">
		<label>状态:</label>
		<select bind:value={statusFilter}>
			<option value="all">全部</option>
			<option value="pending">待收款</option>
			<option value="partial">部分收款</option>
			<option value="paid">已结清</option>
		</select>
	</div>
	<div class="filter-group">
		<label>客户:</label>
		<select bind:value={clientFilter}>
			<option value="all">全部客户</option>
			{#each clients as client}
				<option value={client.id}>{client.name}</option>
			{/each}
		</select>
	</div>
	<div style="margin-left: auto; display: flex; gap: 0.5rem;">
		{#if selectedIds.length > 0}
			<button class="btn btn-success" on:click={() => showBatchPayment = true}>
				批量核销 ({selectedIds.length})
			</button>
		{/if}
		<button class="btn btn-primary" on:click={() => showCreateModal = true}>
			➕ 新建账单
		</button>
	</div>
</div>

{#if loading}
	<div class="loading">
		<div class="loading-spinner"></div>
	</div>
{:else if invoices.length > 0}
	<div class="card">
		<div class="table-container">
			<table>
				<thead>
					<tr>
						<th style="width: 40px;">
							<input 
								type="checkbox" 
								on:change={selectAll}
								checked={selectedIds.length === invoices.filter(i => i.status !== 'paid').length && invoices.filter(i => i.status !== 'paid').length > 0}
							>
						</th>
						<th>账单编号</th>
						<th>客户</th>
						<th>应收金额</th>
						<th>已收金额</th>
						<th>待收金额</th>
						<th>状态</th>
						<th>开票日期</th>
						<th>到期日期</th>
						<th>操作</th>
					</tr>
				</thead>
				<tbody>
					{#each invoices as invoice}
						{@const receivable = parseFloat(invoice.amount.toString()) - parseFloat(invoice.discountAmount.toString())}
						{@const paid = parseFloat(invoice.paidAmount.toString())}
						{@const pending = receivable - paid}
						<tr class:selected={selectedIds.includes(invoice.id)}>
							<td>
								<input 
									type="checkbox" 
									checked={selectedIds.includes(invoice.id)}
									on:change={() => toggleSelect(invoice.id)}
									disabled={invoice.status === 'paid'}
								>
							</td>
							<td><strong>{invoice.invoiceNumber}</strong></td>
							<td>{invoice.client?.name || '-'}</td>
							<td>{formatCurrency(receivable)}</td>
							<td style="color: var(--success)">{formatCurrency(paid)}</td>
							<td style="color: {pending > 0 ? 'var(--warning)' : 'var(--success)'}; font-weight: 600;">
								{formatCurrency(pending)}
							</td>
							<td>
								<span class="status-badge status-{invoice.status}">
									{invoiceStatusLabels[invoice.status as keyof typeof invoiceStatusLabels]}
								</span>
							</td>
							<td>{formatDate(invoice.issueDate)}</td>
							<td>{invoice.dueDate ? formatDate(invoice.dueDate) : '-'}</td>
							<td>
								{#if invoice.status !== 'paid'}
									<button class="btn btn-sm btn-success" on:click={() => openPaymentModal(invoice)}>
										登记收款
									</button>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{:else}
	<div class="empty-state card">
		<div class="empty-icon">📋</div>
		<div class="empty-title">暂无账单</div>
		<div class="empty-desc">点击"新建账单"创建第一个账单</div>
	</div>
{/if}

<!-- 新建账单弹窗 -->
{#if showCreateModal}
	<div class="modal-overlay" on:click|self={() => { showCreateModal = false; resetNewInvoice(); }}>
		<div class="modal">
			<div class="modal-header">
				<h3 class="modal-title">新建账单</h3>
				<button class="modal-close" on:click={() => { showCreateModal = false; resetNewInvoice(); }}>&times;</button>
			</div>
			<div class="modal-body">
				<div class="form-group">
					<label class="form-label">客户 *</label>
					<select class="form-select" bind:value={newInvoice.clientId} required>
						<option value="">选择客户</option>
						{#each clients as client}
							<option value={client.id}>{client.name}</option>
						{/each}
					</select>
				</div>
				<div class="form-row">
					<div class="form-group">
						<label class="form-label">金额 *</label>
						<input class="form-input" type="number" step="0.01" bind:value={newInvoice.amount} placeholder="0.00" required>
					</div>
					<div class="form-group">
						<label class="form-label">折扣金额</label>
						<input class="form-input" type="number" step="0.01" bind:value={newInvoice.discountAmount} placeholder="0.00">
					</div>
				</div>
				<div class="form-group">
					<label class="form-label">到期日期</label>
					<input class="form-input" type="date" bind:value={newInvoice.dueDate}>
				</div>
				<div class="form-group">
					<label class="form-label">备注</label>
					<textarea class="form-textarea" bind:value={newInvoice.note} placeholder="选填"></textarea>
				</div>
			</div>
			<div class="modal-footer">
				<button class="btn btn-secondary" on:click={() => { showCreateModal = false; resetNewInvoice(); }}>取消</button>
				<button class="btn btn-primary" on:click={createInvoice} disabled={!newInvoice.clientId || !newInvoice.amount}>创建</button>
			</div>
		</div>
	</div>
{/if}

<!-- 登记收款弹窗 -->
{#if showPaymentModal && selectedInvoice}
	{@const receivable = parseFloat(selectedInvoice.amount.toString()) - parseFloat(selectedInvoice.discountAmount.toString())}
	{@const paid = parseFloat(selectedInvoice.paidAmount.toString())}
	{@const maxAmount = receivable - paid}
	<div class="modal-overlay" on:click|self={() => { showPaymentModal = false; resetNewPayment(); }}>
		<div class="modal">
			<div class="modal-header">
				<h3 class="modal-title">登记收款 - {selectedInvoice.invoiceNumber}</h3>
				<button class="modal-close" on:click={() => { showPaymentModal = false; resetNewPayment(); }}>&times;</button>
			</div>
			<div class="modal-body">
				<div style="margin-bottom: 1rem; padding: 1rem; background: var(--background); border-radius: var(--radius);">
					<p><strong>客户:</strong> {selectedInvoice.client?.name}</p>
					<p><strong>应收总额:</strong> {formatCurrency(receivable)}</p>
					<p><strong>已收金额:</strong> {formatCurrency(paid)}</p>
					<p><strong>本次最多可收:</strong> <strong style="color: var(--primary)">{formatCurrency(maxAmount)}</strong></p>
				</div>
				<div class="form-row">
					<div class="form-group">
						<label class="form-label">本次收款金额 *</label>
						<input class="form-input" type="number" step="0.01" max={maxAmount} bind:value={newPayment.amount} placeholder="0.00" required>
					</div>
					<div class="form-group">
						<label class="form-label">支付方式 *</label>
						<select class="form-select" bind:value={newPayment.paymentMethod}>
							{#each Object.entries(paymentMethodLabels) as [value, label]}
								<option value={value}>{label}</option>
							{/each}
						</select>
					</div>
				</div>
				<div class="form-group">
					<label class="form-label">付款方</label>
					<input class="form-input" type="text" bind:value={newPayment.payer} placeholder="选填">
				</div>
				<div class="form-group">
					<label class="form-label">备注</label>
					<textarea class="form-textarea" bind:value={newPayment.note} placeholder="选填"></textarea>
				</div>
			</div>
			<div class="modal-footer">
				<button class="btn btn-secondary" on:click={() => { showPaymentModal = false; resetNewPayment(); }}>取消</button>
				<button class="btn btn-success" on:click={registerPayment} disabled={!newPayment.amount || parseFloat(newPayment.amount) <= 0}>确认收款</button>
			</div>
		</div>
	</div>
{/if}

<!-- 批量核销弹窗 -->
{#if showBatchPayment}
	<div class="modal-overlay" on:click|self={() => { showBatchPayment = false; }}>
		<div class="modal">
			<div class="modal-header">
				<h3 class="modal-title">批量核销确认</h3>
				<button class="modal-close" on:click={() => { showBatchPayment = false; }}>&times;</button>
			</div>
			<div class="modal-body">
				<p>确定要核销以下 {selectedIds.length} 笔账单吗？</p>
				<div style="margin: 1rem 0; padding: 1rem; background: var(--background); border-radius: var(--radius); max-height: 200px; overflow-y: auto;">
					{#each selectedIds as id}
						{@const inv = invoices.find(i => i.id === id)}
						{#if inv}
							<div style="padding: 0.25rem 0; display: flex; justify-content: space-between;">
								<span>{inv.invoiceNumber} - {inv.client?.name}</span>
								<span style="color: var(--warning)">
									{formatCurrency(parseFloat(inv.amount.toString()) - parseFloat(inv.discountAmount.toString()) - parseFloat(inv.paidAmount.toString()))}
								</span>
							</div>
						{/if}
					{/each}
				</div>
				<p style="text-align: right; font-weight: 600;">
					合计待核销: <span style="color: var(--primary); font-size: 1.25rem;">{formatCurrency(totalSelectedAmount)}</span>
				</p>
				<p style="color: var(--text-secondary); font-size: 0.875rem; margin-top: 1rem;">
					⚠️ 批量核销功能需要选择支付方式，此处为演示高级交互功能。实际使用中请逐笔登记收款。
				</p>
			</div>
			<div class="modal-footer">
				<button class="btn btn-secondary" on:click={() => { showBatchPayment = false; }}>取消</button>
				<button class="btn btn-success" on:click={() => { showBatchPayment = false; selectedIds = []; }}>确认批量核销</button>
			</div>
		</div>
	</div>
{/if}

<style>
	tr.selected {
		background: rgba(37, 99, 235, 0.05) !important;
	}
</style>
