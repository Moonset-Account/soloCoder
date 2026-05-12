<script lang="ts">
	import { page } from '$app/stores';
	import '$lib/styles/global.css';

	const navItems = [
		{ path: '/', label: '仪表盘', icon: '📊' },
		{ path: '/invoices', label: '账单管理', icon: '📋' },
		{ path: '/projects', label: '项目管理', icon: '🎬' },
		{ path: '/stats', label: '经营统计', icon: '📈' }
	];
</script>

<div class="app-container">
	<header class="app-header">
		<div class="header-content">
			<div class="logo">
				<span class="logo-icon">🎥</span>
				<h1>短视频剪辑工作室</h1>
			</div>
			<nav class="main-nav">
				{#each navItems as item}
					<a href={item.path} class:nav-active={$page.url.pathname === item.path}>
						<span class="nav-icon">{item.icon}</span>
						<span class="nav-label">{item.label}</span>
					</a>
				{/each}
			</nav>
		</div>
	</header>

	<main class="app-main">
		<slot />
	</main>

	<footer class="app-footer">
		<p>&copy; 2024 短视频剪辑工作室财务管理系统</p>
	</footer>
</div>
