<script lang="ts">
  import { onMount, afterUpdate } from 'svelte';
  import { Chart, registerables } from 'chart.js';
  import type { PageData } from './$types';
  
  Chart.register(...registerables);
  
  export let data: PageData;
  
  let loading = true;
  let stats: any = null;
  let alerts: any[] = [];
  let rabbits: any[] = [];
  let weightRecords: any[] = [];
  
  let selectedTimeRange = '30';
  let selectedRabbitId: string | null = null;
  let selectedAlert: any = null;
  let showResolveModal = false;
  let resolveNotes = '';
  
  let weightTrendCanvas: HTMLCanvasElement;
  let distributionCanvas: HTMLCanvasElement;
  let weightTrendChart: Chart | null = null;
  let distributionChart: Chart | null = null;
  
  const timeRanges = [
    { value: '7', label: '近7天' },
    { value: '14', label: '近14天' },
    { value: '30', label: '近30天' },
    { value: '90', label: '近90天' }
  ];
  
  onMount(async () => {
    await loadStats();
    await loadAlerts();
    await loadRabbits();
    loading = false;
  });
  
  afterUpdate(() => {
    if (!loading && weightTrendCanvas && !weightTrendChart) {
      initCharts();
    }
  });
  
  async function loadStats() {
    try {
      const res = await fetch('/api/stats');
      const result = await res.json();
      if (result.success) {
        stats = result.data;
        updateCharts();
      }
    } catch (e) {
      console.error('加载统计数据失败', e);
    }
  }
  
  async function loadAlerts() {
    try {
      const res = await fetch('/api/alerts?status=PENDING');
      const result = await res.json();
      if (result.success) alerts = result.data;
    } catch (e) {
      console.error('加载告警失败', e);
    }
  }
  
  async function loadRabbits() {
    try {
      const res = await fetch('/api/rabbits');
      const result = await res.json();
      if (result.success) rabbits = result.data;
    } catch (e) {
      console.error('加载兔子列表失败', e);
    }
  }
  
  async function loadWeightRecords(rabbitId: string) {
    try {
      const res = await fetch(`/api/weight-records?rabbitId=${rabbitId}`);
      const result = await res.json();
      if (result.success) {
        weightRecords = result.data;
        updateTrendChart();
      }
    } catch (e) {
      console.error('加载称重记录失败', e);
    }
  }
  
  function initCharts() {
    const trendCtx = weightTrendCanvas.getContext('2d');
    if (trendCtx) {
      weightTrendChart = new Chart(trendCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: '平均体重 (g)',
            data: [],
            borderColor: '#1e3a5f',
            backgroundColor: 'rgba(30, 58, 95, 0.1)',
            fill: true,
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick: (event, elements) => {
            if (elements.length > 0) {
              const index = elements[0].index;
              console.log('点击数据点:', index);
            }
          },
          plugins: {
            legend: {
              display: true,
              position: 'top'
            }
          },
          scales: {
            y: {
              beginAtZero: false
            }
          }
        }
      });
    }
    
    const distCtx = distributionCanvas.getContext('2d');
    if (distCtx) {
      distributionChart = new Chart(distCtx, {
        type: 'bar',
        data: {
          labels: ['正常', '警告', '异常'],
          datasets: [{
            label: '记录数',
            data: [0, 0, 0],
            backgroundColor: ['#22c55e', '#f59e0b', '#ef4444']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          }
        }
      });
    }
    
    updateCharts();
  }
  
  function updateCharts() {
    if (weightTrendChart && stats?.weightTrend) {
      weightTrendChart.data.labels = stats.weightTrend
        .slice(-parseInt(selectedTimeRange))
        .map((d: any) => new Date(d.recordedAt).toLocaleDateString());
      weightTrendChart.data.datasets[0].data = stats.weightTrend
        .slice(-parseInt(selectedTimeRange))
        .map((d: any) => d._avg.weight);
      weightTrendChart.update();
    }
    
    if (distributionChart && weightRecords.length > 0) {
      const normal = weightRecords.filter(r => r.status === 'NORMAL').length;
      const warning = weightRecords.filter(r => r.status === 'WARNING').length;
      const abnormal = weightRecords.filter(r => r.status === 'ABNORMAL').length;
      distributionChart.data.datasets[0].data = [normal, warning, abnormal];
      distributionChart.update();
    }
  }
  
  function updateTrendChart() {
    if (weightTrendChart && weightRecords.length > 0) {
      const sortedRecords = [...weightRecords].sort((a, b) => 
        new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
      ).slice(-parseInt(selectedTimeRange));
      
      weightTrendChart.data.labels = sortedRecords.map(r => 
        new Date(r.recordedAt).toLocaleDateString()
      );
      weightTrendChart.data.datasets[0].data = sortedRecords.map(r => r.weight);
      weightTrendChart.data.datasets[0].label = '体重 (g)';
      weightTrendChart.update();
    }
    updateCharts();
  }
  
  async function acknowledgeAlert(alert: any) {
    try {
      const res = await fetch(`/api/alerts/${alert.id}/acknowledge`, {
        method: 'POST'
      });
      const result = await res.json();
      if (result.success) {
        await loadAlerts();
      }
    } catch (e) {
      console.error('确认告警失败', e);
    }
  }
  
  async function resolveAlert() {
    if (!selectedAlert) return;
    
    try {
      const res = await fetch(`/api/alerts/${selectedAlert.id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: resolveNotes })
      });
      const result = await res.json();
      if (result.success) {
        await loadAlerts();
        showResolveModal = false;
        selectedAlert = null;
        resolveNotes = '';
      }
    } catch (e) {
      console.error('解决告警失败', e);
    }
  }
  
  function selectRabbit(rabbit: any) {
    selectedRabbitId = rabbit.id;
    loadWeightRecords(rabbit.id);
  }
  
  $: if (selectedTimeRange && !loading) {
    updateCharts();
  }
  
  function getAlertLevelClass(level: string) {
    switch (level) {
      case 'CRITICAL': return 'alert-critical';
      case 'WARNING': return 'alert-warning';
      case 'INFO': return 'alert-info';
      default: return '';
    }
  }
  
  function getAlertLevelText(level: string) {
    switch (level) {
      case 'CRITICAL': return '严重';
      case 'WARNING': return '警告';
      case 'INFO': return '信息';
      default: return level;
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'NORMAL': return 'status-normal';
      case 'WARNING': return 'status-warning';
      case 'ABNORMAL': return 'status-abnormal';
      default: return '';
    }
  }

  function getStatusText(status: string) {
    switch (status) {
      case 'NORMAL': return '正常';
      case 'WARNING': return '警告';
      case 'ABNORMAL': return '异常';
      default: return status;
    }
  }
</script>

<div class="page-container">
  <div class="page-header">
    <div>
      <h1>📊 趋势分析与告警处理</h1>
      <p class="subtitle">体重趋势监控、异常告警处理与结果复盘</p>
    </div>
    <div class="time-range-selector">
      <span class="label">时间范围:</span>
      {#each timeRanges as range}
        <button 
          class="range-btn"
          class:active={selectedTimeRange === range.value}
          on:click={() => selectedTimeRange = range.value}
        >
          {range.label}
        </button>
      {/each}
    </div>
  </div>

  {#if loading}
    <div class="loading-container">
      <div class="spinner"></div>
      <p>加载中...</p>
    </div>
  {:else}
    <div class="summary-cards">
      <div class="summary-card">
        <div class="card-icon">🐰</div>
        <div class="card-content">
          <span class="card-value">{stats?.overview?.totalRabbits || 0}</span>
          <span class="card-label">总兔子数</span>
        </div>
      </div>
      <div class="summary-card">
        <div class="card-icon">📝</div>
        <div class="card-content">
          <span class="card-value">{stats?.overview?.totalRecords || 0}</span>
          <span class="card-label">称重记录</span>
        </div>
      </div>
      <div class="summary-card warning">
        <div class="card-icon">⚠️</div>
        <div class="card-content">
          <span class="card-value">{stats?.alerts?.warning || 0}</span>
          <span class="card-label">警告告警</span>
        </div>
      </div>
      <div class="summary-card critical">
        <div class="card-icon">🚨</div>
        <div class="card-content">
          <span class="card-value">{stats?.alerts?.critical || 0}</span>
          <span class="card-label">严重告警</span>
        </div>
      </div>
    </div>

    <div class="charts-row">
      <div class="chart-card">
        <div class="chart-header">
          <h3>📈 体重趋势图</h3>
          {#if selectedRabbitId}
            <span class="rabbit-filter">
              查看: {rabbits.find(r => r.id === selectedRabbitId)?.tagNumber || '全部'}
              <button class="clear-btn" on:click={() => { selectedRabbitId = null; updateCharts(); }}>清除</button>
            </span>
          {/if}
        </div>
        <div class="chart-container">
          <canvas bind:this={weightTrendCanvas}></canvas>
        </div>
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3>📊 状态分布</h3>
        </div>
        <div class="chart-container">
          <canvas bind:this={distributionCanvas}></canvas>
        </div>
      </div>
    </div>

    <div class="content-grid">
      <div class="panel rabbit-list-panel">
        <div class="panel-header">
          <h3>🐇 选择个体查看趋势</h3>
        </div>
        <div class="rabbit-grid">
          {#each rabbits as rabbit}
            <div 
              class="rabbit-card"
              class:selected={selectedRabbitId === rabbit.id}
              on:click={() => selectRabbit(rabbit)}
            >
              <div class="rabbit-tag">{rabbit.tagNumber}</div>
              <div class="rabbit-name">{rabbit.name}</div>
              <div class="rabbit-group">{rabbit.group}</div>
            </div>
          {/each}
        </div>
      </div>

      <div class="panel alerts-panel">
        <div class="panel-header">
          <h3>🚨 待处理告警</h3>
          <span class="alert-count">{alerts.length} 条</span>
        </div>
        
        <div class="alerts-list">
          {#each alerts as alert}
            <div class="alert-item {getAlertLevelClass(alert.level)}">
              <div class="alert-content">
                <div class="alert-header">
                  <span class="alert-badge">{getAlertLevelText(alert.level)}</span>
                  <span class="alert-time">{new Date(alert.createdAt).toLocaleString()}</span>
                </div>
                <p class="alert-message">{alert.message}</p>
                <div class="alert-rabbit">
                  <span class="tag">{alert.rabbit?.tagNumber}</span>
                  <span class="name">{alert.rabbit?.name}</span>
                </div>
              </div>
              <div class="alert-actions">
                {#if data.user?.role === 'ADMIN' || data.user?.role === 'OPERATOR'}
                  <button class="action-btn ack-btn" on:click={() => acknowledgeAlert(alert)}>
                    确认
                  </button>
                  <button class="action-btn resolve-btn" on:click={() => { selectedAlert = alert; showResolveModal = true; }}>
                    解决
                  </button>
                {/if}
              </div>
            </div>
          {/each}
          
          {#if alerts.length === 0}
            <div class="empty-state">
              <span class="empty-icon">✅</span>
              <p>暂无待处理告警</p>
            </div>
          {/if}
        </div>
      </div>
    </div>

    {#if weightRecords.length > 0}
      <div class="panel records-table-panel">
        <div class="panel-header">
          <h3>📋 称重记录明细</h3>
        </div>
        <div class="table-container">
          <table class="records-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>耳标号</th>
                <th>体重(g)</th>
                <th>换算(kg)</th>
                <th>状态</th>
                <th>录入人</th>
              </tr>
            </thead>
            <tbody>
              {#each weightRecords.slice(0, 20) as record}
                <tr class="{getStatusColor(record.status)}">
                  <td>{new Date(record.recordedAt).toLocaleDateString()}</td>
                  <td><span class="tag-small">{record.rabbit?.tagNumber}</span></td>
                  <td class="weight-cell">{record.weight}</td>
                  <td>{record.convertedWeight}</td>
                  <td><span class="status-badge-small {getStatusColor(record.status)}">{getStatusText(record.status)}</span></td>
                  <td>{record.recordedBy}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/if}
  {/if}
</div>

{#if showResolveModal && selectedAlert}
  <div class="modal-overlay" on:click={() => showResolveModal = false}>
    <div class="modal-content" on:click|stopPropagation>
      <div class="modal-header">
        <h3>✅ 解决告警</h3>
        <button class="close-btn" on:click={() => showResolveModal = false}>×</button>
      </div>
      <div class="modal-body">
        <div class="alert-preview">
          <p><strong>{selectedAlert.message}</strong></p>
          <p class="text-muted">{selectedAlert.rabbit?.tagNumber} - {new Date(selectedAlert.createdAt).toLocaleString()}</p>
        </div>
        <div class="form-group">
          <label>处理说明</label>
          <textarea 
            bind:value={resolveNotes}
            placeholder="请输入处理说明..."
            class="form-textarea"
            rows="4"
          />
        </div>
        <button class="submit-btn full-width" on:click={resolveAlert}>
          确认解决
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .page-container {
    padding: 24px;
    max-width: 1600px;
    margin: 0 auto;
  }
  
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 24px;
    flex-wrap: wrap;
    gap: 16px;
  }
  
  .page-header h1 {
    margin: 0 0 8px 0;
    font-size: 28px;
    color: #1e3a5f;
  }
  
  .subtitle {
    margin: 0;
    color: #6b7280;
  }
  
  .time-range-selector {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .time-range-selector .label {
    font-size: 14px;
    color: #6b7280;
    margin-right: 8px;
  }
  
  .range-btn {
    padding: 8px 16px;
    border: 1px solid #d1d5db;
    background: white;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.2s;
  }
  
  .range-btn:hover {
    background: #f3f4f6;
  }
  
  .range-btn.active {
    background: #1e3a5f;
    color: white;
    border-color: #1e3a5f;
  }
  
  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px;
  }
  
  .spinner {
    width: 40px;
    height: 40px;
    border: 4px solid #e5e7eb;
    border-top-color: #1e3a5f;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  
  .summary-cards {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 24px;
  }
  
  .summary-card {
    background: white;
    border-radius: 16px;
    padding: 20px;
    display: flex;
    align-items: center;
    gap: 16px;
    box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  }
  
  .summary-card.warning {
    border-left: 4px solid #f59e0b;
  }
  
  .summary-card.critical {
    border-left: 4px solid #ef4444;
  }
  
  .card-icon {
    font-size: 32px;
  }
  
  .card-content {
    flex: 1;
  }
  
  .card-value {
    display: block;
    font-size: 28px;
    font-weight: 700;
    color: #1e3a5f;
  }
  
  .card-label {
    font-size: 13px;
    color: #6b7280;
  }
  
  .charts-row {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 24px;
    margin-bottom: 24px;
  }
  
  .chart-card {
    background: white;
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  }
  
  .chart-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }
  
  .chart-header h3 {
    margin: 0;
    font-size: 16px;
    color: #1e3a5f;
  }
  
  .rabbit-filter {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: #6b7280;
  }
  
  .clear-btn {
    background: none;
    border: none;
    color: #3b82f6;
    cursor: pointer;
    font-size: 12px;
  }
  
  .chart-container {
    height: 300px;
  }
  
  .content-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-bottom: 24px;
  }
  
  .panel {
    background: white;
    border-radius: 16px;
    box-shadow: 0 2px 12px rgba(0,0,0,0.06);
    overflow: hidden;
  }
  
  .panel-header {
    padding: 20px;
    border-bottom: 1px solid #e5e7eb;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .panel-header h3 {
    margin: 0;
    font-size: 16px;
    color: #1e3a5f;
  }
  
  .alert-count {
    background: #fee2e2;
    color: #dc2626;
    padding: 4px 12px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 600;
  }
  
  .rabbit-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 12px;
    padding: 20px;
    max-height: 400px;
    overflow-y: auto;
  }
  
  .rabbit-card {
    background: #f8fafc;
    border: 2px solid transparent;
    border-radius: 12px;
    padding: 16px;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
  }
  
  .rabbit-card:hover {
    background: #eff6ff;
    border-color: #3b82f6;
  }
  
  .rabbit-card.selected {
    background: #eff6ff;
    border-color: #3b82f6;
  }
  
  .rabbit-card .rabbit-tag {
    font-weight: 600;
    color: #1e3a5f;
    font-size: 14px;
    display: block;
    margin-bottom: 4px;
  }
  
  .rabbit-card .rabbit-name {
    font-size: 13px;
    color: #374151;
    display: block;
    margin-bottom: 4px;
  }
  
  .rabbit-card .rabbit-group {
    font-size: 11px;
    color: #6b7280;
  }
  
  .alerts-list {
    max-height: 400px;
    overflow-y: auto;
  }
  
  .alert-item {
    padding: 16px 20px;
    border-bottom: 1px solid #f3f4f6;
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }
  
  .alert-critical {
    background: #fef2f2;
    border-left: 4px solid #ef4444;
  }
  
  .alert-warning {
    background: #fffbeb;
    border-left: 4px solid #f59e0b;
  }
  
  .alert-info {
    background: #eff6ff;
    border-left: 4px solid #3b82f6;
  }
  
  .alert-content {
    flex: 1;
  }
  
  .alert-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }
  
  .alert-badge {
    padding: 2px 8px;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 600;
  }
  
  .alert-critical .alert-badge {
    background: #fee2e2;
    color: #dc2626;
  }
  
  .alert-warning .alert-badge {
    background: #fef3c7;
    color: #d97706;
  }
  
  .alert-info .alert-badge {
    background: #dbeafe;
    color: #2563eb;
  }
  
  .alert-time {
    font-size: 12px;
    color: #6b7280;
  }
  
  .alert-message {
    margin: 0 0 8px 0;
    font-size: 14px;
    color: #374151;
  }
  
  .alert-rabbit .tag {
    background: #1e3a5f;
    color: white;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    margin-right: 8px;
  }
  
  .alert-rabbit .name {
    font-size: 13px;
    color: #6b7280;
  }
  
  .alert-actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .action-btn {
    padding: 6px 12px;
    border: none;
    border-radius: 6px;
    font-size: 12px;
    cursor: pointer;
    font-weight: 500;
  }
  
  .ack-btn {
    background: #dbeafe;
    color: #1d4ed8;
  }
  
  .ack-btn:hover {
    background: #bfdbfe;
  }
  
  .resolve-btn {
    background: #dcfce7;
    color: #166534;
  }
  
  .resolve-btn:hover {
    background: #bbf7d0;
  }
  
  .records-table-panel {
    margin-bottom: 24px;
  }
  
  .table-container {
    overflow-x: auto;
  }
  
  .records-table {
    width: 100%;
    border-collapse: collapse;
  }
  
  .records-table th {
    background: #f8fafc;
    padding: 12px 20px;
    text-align: left;
    font-size: 13px;
    font-weight: 600;
    color: #6b7280;
    border-bottom: 2px solid #e5e7eb;
  }
  
  .records-table td {
    padding: 12px 20px;
    border-bottom: 1px solid #f3f4f6;
    font-size: 14px;
  }
  
  .records-table tr.status-warning {
    background: #fffbeb;
  }
  
  .records-table tr.status-abnormal {
    background: #fef2f2;
  }
  
  .tag-small {
    background: #1e3a5f;
    color: white;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
  }
  
  .weight-cell {
    font-weight: 600;
    color: #1e3a5f;
  }
  
  .status-badge-small {
    padding: 2px 8px;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 600;
  }
  
  .status-badge-small.status-normal {
    background: #dcfce7;
    color: #166534;
  }
  
  .status-badge-small.status-warning {
    background: #fef3c7;
    color: #92400e;
  }
  
  .status-badge-small.status-abnormal {
    background: #fee2e2;
    color: #991b1b;
  }
  
  .empty-state {
    padding: 60px 20px;
    text-align: center;
  }
  
  .empty-icon {
    font-size: 48px;
    display: block;
    margin-bottom: 16px;
  }
  
  .empty-state p {
    margin: 0;
    color: #6b7280;
  }
  
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 20px;
  }
  
  .modal-content {
    background: white;
    border-radius: 16px;
    width: 100%;
    max-width: 500px;
  }
  
  .modal-header {
    padding: 20px;
    border-bottom: 1px solid #e5e7eb;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .modal-header h3 {
    margin: 0;
    color: #1e3a5f;
  }
  
  .close-btn {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: none;
    background: #f3f4f6;
    font-size: 20px;
    cursor: pointer;
  }
  
  .modal-body {
    padding: 20px;
  }
  
  .alert-preview {
    background: #fef2f2;
    padding: 16px;
    border-radius: 8px;
    margin-bottom: 20px;
  }
  
  .alert-preview p {
    margin: 0 0 8px 0;
  }
  
  .text-muted {
    color: #6b7280;
    font-size: 13px;
  }
  
  .form-group {
    margin-bottom: 16px;
  }
  
  .form-group label {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 500;
    color: #374151;
  }
  
  .form-textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    font-size: 14px;
    box-sizing: border-box;
    resize: vertical;
  }
  
  .submit-btn {
    padding: 12px;
    background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  
  .submit-btn.full-width {
    width: 100%;
  }
  
  @media (max-width: 1200px) {
    .charts-row {
      grid-template-columns: 1fr;
    }
    
    .content-grid {
      grid-template-columns: 1fr;
    }
  }
  
  @media (max-width: 768px) {
    .page-container {
      padding: 16px;
    }
    
    .summary-cards {
      grid-template-columns: repeat(2, 1fr);
    }
    
    .time-range-selector {
      width: 100%;
      overflow-x: auto;
    }
  }
</style>
