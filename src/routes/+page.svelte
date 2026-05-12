<script lang="ts">
  import { onMount } from 'svelte';
  import type { PageData } from './$types';
  
  export let data: PageData;
  
  let loading = true;
  let submitting = false;
  let rabbits: any[] = [];
  let weightRecords: any[] = [];
  let selectedRabbit: any = null;
  let selectedRecord: any = null;
  
  let formData = {
    weight: '',
    notes: '',
    anomalies: ''
  };
  
  let filters = {
    group: '',
    status: ''
  };
  
  let recordFilters = {
    status: ''
  };
  
  let showDetailModal = false;
  
  onMount(async () => {
    await loadRabbits();
    await loadWeightRecords();
    loading = false;
  });
  
  async function loadRabbits() {
    try {
      const params = new URLSearchParams();
      if (filters.group) params.set('group', filters.group);
      if (filters.status) params.set('status', filters.status);
      
      const res = await fetch(`/api/rabbits?${params}`);
      const result = await res.json();
      if (result.success) rabbits = result.data;
    } catch (e) {
      console.error('加载兔子列表失败', e);
    }
  }
  
  async function loadWeightRecords() {
    try {
      const params = new URLSearchParams();
      if (selectedRabbit) params.set('rabbitId', selectedRabbit.id);
      if (recordFilters.status) params.set('status', recordFilters.status);
      
      const res = await fetch(`/api/weight-records?${params}`);
      const result = await res.json();
      if (result.success) weightRecords = result.data;
    } catch (e) {
      console.error('加载称重记录失败', e);
    }
  }
  
  async function submitRecord() {
    if (!selectedRabbit || !formData.weight) return;
    
    submitting = true;
    try {
      const res = await fetch('/api/weight-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rabbitId: selectedRabbit.id,
          weight: formData.weight,
          notes: formData.notes,
          anomalies: formData.anomalies
        })
      });
      
      const result = await res.json();
      if (result.success) {
        formData = { weight: '', notes: '', anomalies: '' };
        await loadWeightRecords();
      }
    } catch (e) {
      console.error('提交记录失败', e);
    }
    submitting = false;
  }
  
  async function lockRecord(record: any) {
    if (record.isLocked) return;
    
    try {
      const res = await fetch(`/api/weight-records/${record.id}/lock`, {
        method: 'POST'
      });
      
      const result = await res.json();
      if (result.success) {
        await loadWeightRecords();
      }
    } catch (e) {
      console.error('锁定记录失败', e);
    }
  }
  
  function selectRabbit(rabbit: any) {
    selectedRabbit = rabbit;
    loadWeightRecords();
  }
  
  function viewRecordDetail(record: any) {
    selectedRecord = record;
    showDetailModal = true;
  }
  
  $: if (filters.group || filters.status) {
    loadRabbits();
  }
  
  $: if (recordFilters.status) {
    loadWeightRecords();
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
  
  const groups = ['A组-对照组', 'B组-实验组1', 'C组-实验组2', 'D组-恢复期'];
</script>

<div class="page-container">
  <div class="page-header">
    <div>
      <h1>📝 称重记录管理</h1>
      <p class="subtitle">实时记录、明细录入与异常标记</p>
    </div>
    <div class="header-stats">
      <div class="stat-card">
        <span class="stat-value">{rabbits.length}</span>
        <span class="stat-label">兔子总数</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">{weightRecords.length}</span>
        <span class="stat-label">记录总数</span>
      </div>
    </div>
  </div>

  {#if loading}
    <div class="loading-container">
      <div class="spinner"></div>
      <p>加载中...</p>
    </div>
  {:else}
    <div class="content-grid">
      <div class="panel rabbit-list-panel">
        <div class="panel-header">
          <h3>🐇 兔子列表</h3>
          <div class="filters">
            <select bind:value={filters.group} class="filter-select">
              <option value="">所有分组</option>
              {#each groups as group}
                <option value={group}>{group}</option>
              {/each}
            </select>
            <select bind:value={filters.status} class="filter-select">
              <option value="">所有状态</option>
              <option value="ACTIVE">活跃</option>
              <option value="INACTIVE">非活跃</option>
            </select>
          </div>
        </div>
        
        <div class="rabbit-list">
          {#each rabbits as rabbit}
            <div 
              class="rabbit-item" 
              class:selected={selectedRabbit?.id === rabbit.id}
              on:click={() => selectRabbit(rabbit)}
            >
              <div class="rabbit-tag">{rabbit.tagNumber}</div>
              <div class="rabbit-info">
                <span class="rabbit-name">{rabbit.name}</span>
                <span class="rabbit-group">{rabbit.group}</span>
              </div>
              <div class="rabbit-stats">
                <span class="record-count">{rabbit._count.weightRecords}条记录</span>
              </div>
            </div>
          {/each}
          
          {#if rabbits.length === 0}
            <div class="empty-state">
              <span class="empty-icon">🐰</span>
              <p>暂无兔子数据</p>
            </div>
          {/if}
        </div>
      </div>

      <div class="panel record-entry-panel">
        <div class="panel-header">
          <h3>✏️ 录入称重记录</h3>
        </div>
        
        {#if selectedRabbit}
          <div class="entry-form">
            <div class="selected-rabbit-info">
              <span class="tag">{selectedRabbit.tagNumber}</span>
              <span class="name">{selectedRabbit.name}</span>
              <span class="breed">{selectedRabbit.breed}</span>
            </div>
            
            <div class="weight-range-hint">
              <p>预期体重范围: <strong>{selectedRabbit.expectedMinWeight}g - {selectedRabbit.expectedMaxWeight}g</strong></p>
            </div>
            
            <div class="form-group">
              <label>体重 (g) *</label>
              <input 
                type="number" 
                bind:value={formData.weight}
                placeholder="请输入体重"
                class="form-input"
              />
              {#if formData.weight}
                <p class="converted-weight">
                  ≈ {Math.round(parseFloat(formData.weight) / 10)} kg
                </p>
              {/if}
            </div>
            
            <div class="form-group">
              <label>备注</label>
              <textarea 
                bind:value={formData.notes}
                placeholder="添加备注信息..."
                class="form-textarea"
                rows="2"
              />
            </div>
            
            <div class="form-group">
              <label>异常标记</label>
              <select bind:value={formData.anomalies} class="form-select">
                <option value="">无异常</option>
                <option value="进食异常">进食异常</option>
                <option value="活动减少">活动减少</option>
                <option value="皮毛异常">皮毛异常</option>
                <option value="其他异常">其他异常</option>
              </select>
            </div>
            
            <button 
              class="submit-btn"
              on:click={submitRecord}
              disabled={!formData.weight || submitting}
            >
              {submitting ? '提交中...' : '提交记录'}
            </button>
          </div>
        {:else}
          <div class="empty-state">
            <span class="empty-icon">👆</span>
            <p>请从左侧列表选择一只兔子</p>
          </div>
        {/if}
      </div>

      <div class="panel records-list-panel">
        <div class="panel-header">
          <h3>📋 称重记录明细</h3>
          <select bind:value={recordFilters.status} class="filter-select">
            <option value="">所有状态</option>
            <option value="NORMAL">正常</option>
            <option value="WARNING">警告</option>
            <option value="ABNORMAL">异常</option>
          </select>
        </div>
        
        <div class="records-list">
          {#each weightRecords as record}
            <div class="record-item {getStatusColor(record.status)}" on:click={() => viewRecordDetail(record)}>
              <div class="record-main">
                <div class="record-weight">
                  <span class="weight-value">{record.weight}g</span>
                  <span class="weight-converted">({record.convertedWeight}kg)</span>
                </div>
                <div class="record-meta">
                  <span class="record-time">{new Date(record.recordedAt).toLocaleString()}</span>
                  <span class="record-operator">录入: {record.recordedBy}</span>
                </div>
              </div>
              <div class="record-actions">
                <span class="status-badge {getStatusColor(record.status)}">
                  {getStatusText(record.status)}
                </span>
                {#if record.isLocked}
                  <span class="lock-icon">🔒</span>
                {:else if data.user?.role === 'ADMIN'}
                  <button class="lock-btn" on:click|stopPropagation={() => lockRecord(record)}>
                    锁定
                  </button>
                {/if}
              </div>
            </div>
          {/each}
          
          {#if weightRecords.length === 0}
            <div class="empty-state">
              <span class="empty-icon">📋</span>
              <p>暂无称重记录</p>
            </div>
          {/if}
        </div>
      </div>
    </div>
  {/if}
</div>

{#if showDetailModal && selectedRecord}
  <div class="modal-overlay" on:click={() => showDetailModal = false}>
    <div class="modal-content" on:click|stopPropagation>
      <div class="modal-header">
        <h3>📋 记录详情</h3>
        <button class="close-btn" on:click={() => showDetailModal = false}>×</button>
      </div>
      <div class="modal-body">
        <div class="detail-row">
          <span class="label">耳标号:</span>
          <span class="value">{selectedRecord.rabbit?.tagNumber}</span>
        </div>
        <div class="detail-row">
          <span class="label">体重:</span>
          <span class="value">{selectedRecord.weight}g ({selectedRecord.convertedWeight}kg)</span>
        </div>
        <div class="detail-row">
          <span class="label">录入时间:</span>
          <span class="value">{new Date(selectedRecord.recordedAt).toLocaleString()}</span>
        </div>
        <div class="detail-row">
          <span class="label">录入人:</span>
          <span class="value">{selectedRecord.recordedBy}</span>
        </div>
        <div class="detail-row">
          <span class="label">状态:</span>
          <span class="value status-badge {getStatusColor(selectedRecord.status)}">
            {getStatusText(selectedRecord.status)}
          </span>
        </div>
        {#if selectedRecord.anomalies}
          <div class="detail-row">
            <span class="label">异常:</span>
            <span class="value text-warning">{selectedRecord.anomalies}</span>
          </div>
        {/if}
        {#if selectedRecord.notes}
          <div class="detail-row">
            <span class="label">备注:</span>
            <span class="value">{selectedRecord.notes}</span>
          </div>
        {/if}
        <div class="detail-row">
          <span class="label">锁定状态:</span>
          <span class="value">
            {#if selectedRecord.isLocked}
              🔒 已锁定 ({selectedRecord.lockedBy} @ {new Date(selectedRecord.lockedAt!).toLocaleString()})
            {:else}
              🔓 未锁定
            {/if}
          </span>
        </div>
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
  
  .header-stats {
    display: flex;
    gap: 16px;
  }
  
  .stat-card {
    background: white;
    padding: 16px 24px;
    border-radius: 12px;
    text-align: center;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  }
  
  .stat-value {
    display: block;
    font-size: 28px;
    font-weight: 700;
    color: #1e3a5f;
  }
  
  .stat-label {
    font-size: 12px;
    color: #6b7280;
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
  
  .content-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 24px;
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
  
  .filters {
    display: flex;
    gap: 8px;
  }
  
  .filter-select {
    padding: 6px 12px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 13px;
  }
  
  .rabbit-list {
    max-height: 600px;
    overflow-y: auto;
  }
  
  .rabbit-item {
    padding: 16px 20px;
    border-bottom: 1px solid #f3f4f6;
    cursor: pointer;
    transition: background 0.2s;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .rabbit-item:hover {
    background: #f8fafc;
  }
  
  .rabbit-item.selected {
    background: #eff6ff;
    border-left: 3px solid #3b82f6;
  }
  
  .rabbit-tag {
    font-weight: 600;
    color: #1e3a5f;
    font-size: 14px;
    min-width: 80px;
  }
  
  .rabbit-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .rabbit-name {
    font-size: 14px;
    color: #374151;
  }
  
  .rabbit-group {
    font-size: 12px;
    color: #6b7280;
  }
  
  .rabbit-stats {
    text-align: right;
  }
  
  .record-count {
    font-size: 12px;
    color: #6b7280;
    background: #f3f4f6;
    padding: 2px 8px;
    border-radius: 10px;
  }
  
  .entry-form {
    padding: 20px;
  }
  
  .selected-rabbit-info {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }
  
  .selected-rabbit-info .tag {
    background: #1e3a5f;
    color: white;
    padding: 4px 12px;
    border-radius: 6px;
    font-weight: 600;
    font-size: 13px;
  }
  
  .selected-rabbit-info .name {
    font-weight: 600;
    color: #374151;
  }
  
  .selected-rabbit-info .breed {
    font-size: 13px;
    color: #6b7280;
  }
  
  .weight-range-hint {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 20px;
  }
  
  .weight-range-hint p {
    margin: 0;
    font-size: 13px;
    color: #166534;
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
  
  .form-input, .form-select, .form-textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    font-size: 14px;
    box-sizing: border-box;
  }
  
  .form-input:focus, .form-select:focus, .form-textarea:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }
  
  .converted-weight {
    margin: 6px 0 0 0;
    font-size: 13px;
    color: #6b7280;
  }
  
  .submit-btn {
    width: 100%;
    padding: 12px;
    background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  
  .submit-btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(30, 58, 95, 0.3);
  }
  
  .submit-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  
  .records-list {
    max-height: 600px;
    overflow-y: auto;
  }
  
  .record-item {
    padding: 16px 20px;
    border-bottom: 1px solid #f3f4f6;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    transition: background 0.2s;
  }
  
  .record-item:hover {
    background: #f8fafc;
  }
  
  .record-item.status-warning {
    background: #fffbeb;
    border-left: 3px solid #f59e0b;
  }
  
  .record-item.status-abnormal {
    background: #fef2f2;
    border-left: 3px solid #ef4444;
  }
  
  .record-main {
    flex: 1;
  }
  
  .record-weight {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 4px;
  }
  
  .weight-value {
    font-size: 18px;
    font-weight: 700;
    color: #1e3a5f;
  }
  
  .weight-converted {
    font-size: 13px;
    color: #6b7280;
  }
  
  .record-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  
  .record-time, .record-operator {
    font-size: 12px;
    color: #6b7280;
  }
  
  .record-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .status-badge {
    padding: 4px 10px;
    border-radius: 12px;
    font-size: 11px;
    font-weight: 600;
  }
  
  .status-badge.status-normal {
    background: #dcfce7;
    color: #166534;
  }
  
  .status-badge.status-warning {
    background: #fef3c7;
    color: #92400e;
  }
  
  .status-badge.status-abnormal {
    background: #fee2e2;
    color: #991b1b;
  }
  
  .lock-icon {
    font-size: 16px;
  }
  
  .lock-btn {
    padding: 4px 10px;
    background: #f3f4f6;
    border: none;
    border-radius: 6px;
    font-size: 12px;
    cursor: pointer;
    color: #6b7280;
  }
  
  .lock-btn:hover {
    background: #e5e7eb;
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
    max-height: 80vh;
    overflow-y: auto;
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
  
  .detail-row {
    display: flex;
    padding: 12px 0;
    border-bottom: 1px solid #f3f4f6;
  }
  
  .detail-row .label {
    width: 100px;
    font-weight: 500;
    color: #6b7280;
  }
  
  .detail-row .value {
    flex: 1;
    color: #1e3a5f;
  }
  
  .text-warning {
    color: #dc2626;
  }
  
  @media (max-width: 1200px) {
    .content-grid {
      grid-template-columns: 1fr 1fr;
    }
  }
  
  @media (max-width: 768px) {
    .page-container {
      padding: 16px;
    }
    
    .content-grid {
      grid-template-columns: 1fr;
    }
    
    .page-header {
      flex-direction: column;
    }
    
    .header-stats {
      width: 100%;
    }
    
    .stat-card {
      flex: 1;
    }
  }
</style>
