<script lang="ts">
	import { page } from '$app/stores';
	import '../app.css';

	let currentUser = {
		name: '处理员张三',
		role: 'PROCESSOR',
		email: 'processor@lawfirm.com'
	};

	function getRoleBadgeClass(role: string): string {
		switch (role) {
			case 'ADMIN':
				return 'badge badge-danger';
			case 'REVIEWER':
				return 'badge badge-info';
			default:
				return 'badge badge-primary';
		}
	}

	function getRoleLabel(role: string): string {
		switch (role) {
			case 'ADMIN':
				return '管理员';
			case 'REVIEWER':
				return '审核员';
			default:
				return '处理员';
		}
	}
</script>

<div class="app-container">
	<header class="app-header">
		<div class="header-left">
			<h1 class="app-title">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
					<polyline points="14 2 14 8 20 8" />
					<line x1="16" y1="13" x2="8" y2="13" />
					<line x1="16" y1="17" x2="8" y2="17" />
					<polyline points="10 9 9 9 8 9" />
				</svg>
				法务函批量处理系统
			</h1>
		</div>
		<div class="header-right">
			<div class="user-info">
				<span class={getRoleBadgeClass(currentUser.role)}>
					{getRoleLabel(currentUser.role)}
				</span>
				<span class="user-name">{currentUser.name}</span>
			</div>
		</div>
	</header>

	<nav class="app-nav">
		<a href="/" class="nav-item" class:active={$page.url.pathname === '/'}>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<polyline points="9 11 12 14 22 4" />
				<path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
			</svg>
			批量处理
		</a>
		<a href="/exceptions" class="nav-item" class:active={$page.url.pathname === '/exceptions'}>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="12" cy="12" r="10" />
				<line x1="12" y1="8" x2="12" y2="12" />
				<line x1="12" y1="16" x2="12.01" y2="16" />
			</svg>
			异常管理
		</a>
		<a href="/audit" class="nav-item" class:active={$page.url.pathname === '/audit'}>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<polyline points="1 4 1 10 7 10" />
				<path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
			</svg>
			审计日志
		</a>
		{#if currentUser.role === 'ADMIN'}
			<a href="/admin" class="nav-item" class:active={$page.url.pathname === '/admin'}>
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="3" />
					<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1.13 1.51V21h-6v-2.5a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0-1.82-.33l-.06-.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1.13H3v6h2.5a1.65 1.65 0 0 0 1.82.33l.06.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0-2.83l-.06-.06a1.65 1.65 0 0 0-.33-1.82V9a1.65 1.65 0 0 0 1.51-1.13L12 3 14.5 7.87a1.65 1.65 0 0 0 1.13 1.51V15z" />
				</svg>
				系统管理
			</a>
		{/if}
	</nav>

	<main class="app-main">
		<slot />
	</main>
</div>

<style>
	.app-container {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	.app-header {
		background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);
		color: white;
		padding: 1rem 1.5rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
	}

	.header-left {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.app-title {
		font-size: 1.25rem;
		font-weight: 600;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: 0;
	}

	.app-title svg {
		width: 28px;
		height: 28px;
	}

	.user-info {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.user-name {
		font-size: 0.875rem;
	}

	.app-nav {
		background: white;
		border-bottom: 1px solid var(--border);
		display: flex;
		padding: 0 1rem;
		gap: 0.25rem;
	}

	.nav-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.875rem 1.25rem;
		color: var(--secondary);
		text-decoration: none;
		font-size: 0.875rem;
		font-weight: 500;
		border-bottom: 2px solid transparent;
		transition: all 0.2s;
	}

	.nav-item svg {
		width: 18px;
		height: 18px;
	}

	.nav-item:hover {
		color: var(--primary);
		background: #f8fafc;
	}

	.nav-item.active {
		color: var(--primary);
		border-bottom-color: var(--primary);
		background: linear-gradient(to bottom, rgba(37, 99, 235, 0.05), transparent);
	}

	.app-main {
		flex: 1;
		padding: 1.5rem;
		background: #f1f5f9;
	}

	@media (max-width: 768px) {
		.app-header {
			padding: 0.875rem 1rem;
		}

		.app-title {
			font-size: 1rem;
		}

		.app-title span {
			display: none;
		}

		.nav-item {
			padding: 0.75rem 0.875rem;
			font-size: 0.8125rem;
		}

		.nav-item span {
			display: none;
		}

		.app-main {
			padding: 1rem;
		}
	}
</style>
