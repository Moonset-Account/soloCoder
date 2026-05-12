import { component$, useSignal, $, useVisibleTask$, useTask$, isServer } from '@builder.io/qwik';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

function getApiBaseUrl() {
  if (isServer) {
    return 'http://localhost:5173';
  }
  return window.location.origin;
}

interface Batch {
  id: number;
  batch_number: string;
  tea_type_name: string;
  tea_category: string;
  location_name: string;
  zone: string;
  quantity: number;
  status: string;
  current_humidity: number;
  ideal_min_humidity: number;
  ideal_max_humidity: number;
  production_date: string;
  expiry_date: string;
}

interface Alert {
  id: number;
  batch_id: number;
  batch_number: string;
  tea_type_name: string;
  location_name: string;
  severity: string;
  message: string;
  humidity_value: number;
  threshold: number;
  acknowledged: number;
  created_at: string;
}

interface InventoryChange {
  id: number;
  batch_id: number;
  batch_number: string;
  tea_type_name: string;
  change_type: string;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  reason: string;
  performed_by: string;
  notes: string;
  created_at: string;
}

interface TeaType {
  id: number;
  name: string;
  category: string;
  ideal_min_humidity: number;
  ideal_max_humidity: number;
}

interface Location {
  id: number;
  name: string;
  zone: string;
  current_humidity: number;
  batch_count?: number;
}

interface Statistics {
  totalBatches: number;
  totalQuantity: number;
  statusStats: { status: string; count: number }[];
  alertStats: { severity: string; count: number }[];
  lossStats: { total_loss_quantity: number; total_loss_value: number };
  categoryStats: { category: string; batch_count: number; total_quantity: number }[];
  locationHumidityStats: Location[];
  replenishmentSuggestions: any[];
}

interface HumidityReading {
  id: number;
  location_id: number;
  humidity: number;
  temperature: number;
  reading_time: string;
}

type TabType = 'inventory' | 'alerts' | 'statistics';
type RoleType = 'admin' | 'warehouse' | 'executive';

export default component$(() => {
  const activeTab = useSignal<TabType>('inventory');
  const currentRole = useSignal<RoleType>('admin');
  
  const batches = useSignal<Batch[]>([]);
  const alerts = useSignal<Alert[]>([]);
  const inventoryChanges = useSignal<InventoryChange[]>([]);
  const teaTypes = useSignal<TeaType[]>([]);
  const locations = useSignal<Location[]>([]);
  const statistics = useSignal<Statistics | null>(null);
  const humidityReadings = useSignal<HumidityReading[]>([]);
  
  const loading = useSignal(true);
  const error = useSignal('');
  
  const filters = useSignal({
    status: '',
    locationId: '',
    teaTypeId: '',
  });
  
  const timeRange = useSignal(7);
  const showBatchModal = useSignal(false);
  const showChangeModal = useSignal(false);
  const selectedBatch = useSignal<Batch | null>(null);
  
  const newBatchForm = useSignal({
    batchNumber: '',
    teaTypeId: '',
    locationId: '',
    quantity: '',
    productionDate: '',
    expiryDate: '',
    notes: '',
  });
  
  const changeForm = useSignal({
    batchId: '',
    changeType: '入库',
    quantityChange: '',
    reason: '',
    notes: '',
  });
  
  const toast = useSignal({ show: false, message: '', type: 'success' });

  const fetchBatches = $(async () => {
    try {
      const params = new URLSearchParams();
      if (filters.value.status) params.append('status', filters.value.status);
      if (filters.value.locationId) params.append('locationId', filters.value.locationId);
      if (filters.value.teaTypeId) params.append('teaTypeId', filters.value.teaTypeId);
      
      const url = `${getApiBaseUrl()}/api/batches?${params}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        batches.value = data.data;
      }
    } catch (e) {
      console.error('Failed to fetch batches:', e);
    }
  });

  const fetchAlerts = $(async () => {
    try {
      const url = `${getApiBaseUrl()}/api/alerts`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        alerts.value = data.data;
      }
    } catch (e) {
      console.error('Failed to fetch alerts:', e);
    }
  });

  const fetchInventoryChanges = $(async () => {
    try {
      const url = `${getApiBaseUrl()}/api/inventory-changes?limit=50`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        inventoryChanges.value = data.data;
      }
    } catch (e) {
      console.error('Failed to fetch changes:', e);
    }
  });

  const fetchStatistics = $(async () => {
    try {
      const url = `${getApiBaseUrl()}/api/statistics`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        statistics.value = data.data;
      }
    } catch (e) {
      console.error('Failed to fetch statistics:', e);
    }
  });

  const fetchHumidityReadings = $(async () => {
    try {
      const url = `${getApiBaseUrl()}/api/humidity-readings?days=${timeRange.value}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        humidityReadings.value = data.data;
      }
    } catch (e) {
      console.error('Failed to fetch humidity readings:', e);
    }
  });

  const fetchMasterData = $(async () => {
    try {
      const baseUrl = getApiBaseUrl();
      const [teaRes, locRes] = await Promise.all([
        fetch(`${baseUrl}/api/tea-types`),
        fetch(`${baseUrl}/api/locations`),
      ]);
      const teaData = await teaRes.json();
      const locData = await locRes.json();
      if (teaData.success) teaTypes.value = teaData.data;
      if (locData.success) locations.value = locData.data;
    } catch (e) {
      console.error('Failed to fetch master data:', e);
    }
  });

  const acknowledgeAlert = $(async (alertId: number) => {
    try {
      const url = `${getApiBaseUrl()}/api/alerts/${alertId}/acknowledge`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acknowledgedBy: currentRole.value }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('告警已确认', 'success');
        await fetchAlerts();
        await fetchStatistics();
      }
    } catch (e) {
      showToast('操作失败', 'error');
    }
  });

  const createBatch = $(async () => {
    try {
      const form = newBatchForm.value;
      if (!form.batchNumber || !form.teaTypeId || !form.locationId || !form.quantity) {
        showToast('请填写必填字段', 'error');
        return;
      }

      const url = `${getApiBaseUrl()}/api/batches`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchNumber: form.batchNumber,
          teaTypeId: parseInt(form.teaTypeId),
          locationId: parseInt(form.locationId),
          quantity: parseInt(form.quantity),
          productionDate: form.productionDate,
          expiryDate: form.expiryDate,
          notes: form.notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('批次创建成功', 'success');
        showBatchModal.value = false;
        newBatchForm.value = {
          batchNumber: '',
          teaTypeId: '',
          locationId: '',
          quantity: '',
          productionDate: '',
          expiryDate: '',
          notes: '',
        };
        await fetchBatches();
        await fetchStatistics();
      } else {
        showToast(data.error || '创建失败', 'error');
      }
    } catch (e) {
      showToast('操作失败', 'error');
    }
  });

  const createInventoryChange = $(async () => {
    try {
      const form = changeForm.value;
      if (!form.batchId || !form.quantityChange) {
        showToast('请填写必填字段', 'error');
        return;
      }

      const url = `${getApiBaseUrl()}/api/inventory-changes`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: parseInt(form.batchId),
          changeType: form.changeType,
          quantityChange: parseInt(form.quantityChange),
          reason: form.reason || form.changeType,
          performedBy: currentRole.value,
          notes: form.notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('库存变更成功', 'success');
        showChangeModal.value = false;
        changeForm.value = {
          batchId: '',
          changeType: '入库',
          quantityChange: '',
          reason: '',
          notes: '',
        };
        await fetchBatches();
        await fetchInventoryChanges();
        await fetchStatistics();
      } else {
        showToast(data.error || '操作失败', 'error');
      }
    } catch (e) {
      showToast('操作失败', 'error');
    }
  });

  const createStocktake = $(async () => {
    try {
      const url = `${getApiBaseUrl()}/api/stocktakes`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ performedBy: currentRole.value }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`盘点单 ${data.data.stocktakeNumber} 创建成功`, 'success');
      }
    } catch (e) {
      showToast('操作失败', 'error');
    }
  });

  const showToast = $(async (message: string, type: string) => {
    toast.value = { show: true, message, type };
    setTimeout(() => {
      toast.value.show = false;
    }, 3000);
  });

  const getHumidityStatus = (humidity: number, min: number, max: number) => {
    if (humidity < min - 5 || humidity > max + 5) return 'danger';
    if (humidity < min || humidity > max) return 'warning';
    return 'normal';
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'normal': return 'badge-normal';
      case 'warning': return 'badge-warning';
      case 'alert': return 'badge-alert';
      default: return 'badge-normal';
    }
  };

  const getSeverityBadgeClass = (severity: string) => {
    switch (severity) {
      case 'critical': return 'badge-critical';
      case 'warning': return 'badge-warning';
      case 'info': return 'badge-info';
      default: return 'badge-info';
    }
  };

  useVisibleTask$(async () => {
    loading.value = true;
    try {
      await Promise.all([
        fetchMasterData(),
        fetchBatches(),
        fetchAlerts(),
        fetchInventoryChanges(),
        fetchStatistics(),
        fetchHumidityReadings(),
      ]);
    } catch (e) {
      error.value = '数据加载失败';
    } finally {
      loading.value = false;
    }
  });

  useTask$(({ track }) => {
    track(() => filters.value);
    track(() => activeTab.value);
    if (activeTab.value === 'inventory') {
      fetchBatches();
    } else if (activeTab.value === 'alerts') {
      fetchAlerts();
    }
  });

  useTask$(({ track }) => {
    track(() => timeRange.value);
    fetchHumidityReadings();
  });

  useVisibleTask$(({ track }) => {
    track(() => humidityReadings.value);
    track(() => statistics.value);
    
    const humidityCanvas = document.getElementById('humidityChart') as HTMLCanvasElement;
    const categoryCanvas = document.getElementById('categoryChart') as HTMLCanvasElement;

    if (humidityCanvas && humidityReadings.value.length > 0) {
      const ctx = humidityCanvas.getContext('2d');
      if (ctx) {
        new Chart(ctx, {
          type: 'line',
          data: {
            labels: humidityReadings.value.slice(-50).map(r => 
              new Date(r.reading_time).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit' })
            ),
            datasets: [{
              label: '湿度 (%)',
              data: humidityReadings.value.slice(-50).map(r => r.humidity),
              borderColor: '#2c5f2d',
              backgroundColor: 'rgba(44, 95, 45, 0.1)',
              fill: true,
              tension: 0.4,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: { min: 30, max: 80 },
            },
          },
        });
      }
    }

    if (categoryCanvas && statistics.value?.categoryStats) {
      const ctx = categoryCanvas.getContext('2d');
      if (ctx) {
        new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: statistics.value.categoryStats.map(s => s.category),
            datasets: [{
              data: statistics.value.categoryStats.map(s => s.total_quantity),
              backgroundColor: ['#2c5f2d', '#97bc62', '#ffd700', '#17a2b8', '#6c757d'],
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
          },
        });
      }
    }
  });

  if (loading.value) {
    return (
      <div class="loading">
        <div class="spinner"></div>
      </div>
    );
  }

  if (error.value) {
    return (
      <div class="error-state">
        <div class="empty-icon">⚠️</div>
        <h3>{error.value}</h3>
      </div>
    );
  }

  return (
    <>
      <header class="header">
        <div class="container">
          <div class="header-content">
            <div>
              <div class="header-title">
                <span>🍵</span>
                <div>
                  <div>茶叶店茶饼存放环境湿度自动预警看板</div>
                  <div class="header-subtitle">实时监控 · 智能预警 · 库存管理</div>
                </div>
              </div>
            </div>
            <div class="user-info">
              <select
                class="role-selector"
                value={currentRole.value}
                onChange$={(e) => currentRole.value = (e.target as HTMLSelectElement).value as RoleType}
              >
                <option value="admin">管理员视图</option>
                <option value="warehouse">仓储人员视图</option>
                <option value="executive">执行人员视图</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <nav class="nav-tabs">
        <div class="container">
          <button
            class={`nav-tab ${activeTab.value === 'inventory' ? 'active' : ''}`}
            onClick$={() => activeTab.value = 'inventory'}
          >
            📦 入库/盘点管理
          </button>
          <button
            class={`nav-tab ${activeTab.value === 'alerts' ? 'active' : ''}`}
            onClick$={() => activeTab.value = 'alerts'}
          >
            ⚠️ 预警分析处理
            {alerts.value.filter(a => !a.acknowledged).length > 0 && (
              <span class="badge badge-alert" style="margin-left: 0.5rem;">
                {alerts.value.filter(a => !a.acknowledged).length}
              </span>
            )}
          </button>
          <button
            class={`nav-tab ${activeTab.value === 'statistics' ? 'active' : ''}`}
            onClick$={() => activeTab.value = 'statistics'}
          >
            📊 统计与补货建议
          </button>
        </div>
      </nav>

      <main class="main-content">
        <div class="container">
          {activeTab.value === 'inventory' && (
            <>
              <div class="stats-grid">
                <div class="stat-card">
                  <div class="stat-value">{statistics.value?.totalBatches || 0}</div>
                  <div class="stat-label">总批次数量</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">{statistics.value?.totalQuantity || 0}</div>
                  <div class="stat-label">总库存数量 (饼)</div>
                </div>
                <div class="stat-card warning">
                  <div class="stat-value">{batches.value.filter(b => b.status === 'warning').length}</div>
                  <div class="stat-label">需关注批次</div>
                </div>
                <div class="stat-card danger">
                  <div class="stat-value">{batches.value.filter(b => b.status === 'alert').length}</div>
                  <div class="stat-label">异常批次</div>
                </div>
              </div>

              <div class="card">
                <div class="card-header">
                  <h2 class="card-title">批次库存管理</h2>
                  <div class="btn-group">
                    {currentRole.value !== 'executive' && (
                      <>
                        <button class="btn btn-primary" onClick$={() => showBatchModal.value = true}>
                          ➕ 新增批次
                        </button>
                        <button class="btn btn-secondary" onClick$={() => showChangeModal.value = true}>
                          📝 库存变更
                        </button>
                      </>
                    )}
                    {currentRole.value === 'admin' && (
                      <button class="btn btn-secondary" onClick$={createStocktake}>
                        📋 创建盘点单
                      </button>
                    )}
                  </div>
                </div>

                <div class="filters">
                  <div class="filter-group">
                    <label class="filter-label">状态筛选</label>
                    <select
                      class="filter-select"
                      value={filters.value.status}
                      onChange$={(e) => filters.value.status = (e.target as HTMLSelectElement).value}
                    >
                      <option value="">全部状态</option>
                      <option value="normal">正常</option>
                      <option value="warning">需关注</option>
                      <option value="alert">异常</option>
                    </select>
                  </div>
                  <div class="filter-group">
                    <label class="filter-label">茶类筛选</label>
                    <select
                      class="filter-select"
                      value={filters.value.teaTypeId}
                      onChange$={(e) => filters.value.teaTypeId = (e.target as HTMLSelectElement).value}
                    >
                      <option value="">全部茶类</option>
                      {teaTypes.value.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div class="filter-group">
                    <label class="filter-label">库区筛选</label>
                    <select
                      class="filter-select"
                      value={filters.value.locationId}
                      onChange$={(e) => filters.value.locationId = (e.target as HTMLSelectElement).value}
                    >
                      <option value="">全部库区</option>
                      {locations.value.map(l => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {batches.value.length === 0 ? (
                  <div class="empty-state">
                    <div class="empty-icon">📦</div>
                    <p>暂无批次数据</p>
                  </div>
                ) : (
                  <div class="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>批次号</th>
                          <th>茶类</th>
                          <th>存放位置</th>
                          <th>数量 (饼)</th>
                          <th>当前湿度</th>
                          <th>理想范围</th>
                          <th>状态</th>
                          <th>有效期</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {batches.value.map(batch => {
                          const humidityStatus = getHumidityStatus(
                            batch.current_humidity,
                            batch.ideal_min_humidity,
                            batch.ideal_max_humidity
                          );
                          return (
                            <tr key={batch.id} class={batch.status === 'alert' ? 'highlight-alert' : batch.status === 'warning' ? 'highlight-warning' : ''}>
                              <td><strong>{batch.batch_number}</strong></td>
                              <td>{batch.tea_type_name}</td>
                              <td>{batch.location_name}</td>
                              <td><strong>{batch.quantity}</strong></td>
                              <td>
                                <div class="humidity-indicator">
                                  <span class="humidity-value">{batch.current_humidity}%</span>
                                  <div class="humidity-bar">
                                    <div
                                      class={`humidity-fill ${humidityStatus}`}
                                      style={{ width: `${Math.min(batch.current_humidity, 100)}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                              <td>{batch.ideal_min_humidity}% - {batch.ideal_max_humidity}%</td>
                              <td>
                                <span class={`badge ${getStatusBadgeClass(batch.status)}`}>
                                  {batch.status === 'normal' ? '正常' : batch.status === 'warning' ? '需关注' : '异常'}
                                </span>
                              </td>
                              <td>{new Date(batch.expiry_date).toLocaleDateString('zh-CN')}</td>
                              <td>
                                <div class="btn-group">
                                  <button
                                    class="btn btn-sm btn-secondary"
                                    onClick$={() => {
                                      selectedBatch.value = batch;
                                      changeForm.value.batchId = batch.id.toString();
                                      showChangeModal.value = true;
                                    }}
                                  >
                                    变更
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div class="card">
                <div class="card-header">
                  <h2 class="card-title">库存变更记录</h2>
                </div>
                {inventoryChanges.value.length === 0 ? (
                  <div class="empty-state">
                    <div class="empty-icon">📝</div>
                    <p>暂无变更记录</p>
                  </div>
                ) : (
                  <div class="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>时间</th>
                          <th>批次号</th>
                          <th>茶类</th>
                          <th>变更类型</th>
                          <th>变更数量</th>
                          <th>变更前</th>
                          <th>变更后</th>
                          <th>原因</th>
                          <th>操作人</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inventoryChanges.value.map(change => (
                          <tr key={change.id}>
                            <td>{new Date(change.created_at).toLocaleString('zh-CN')}</td>
                            <td>{change.batch_number}</td>
                            <td>{change.tea_type_name}</td>
                            <td>
                              <span class={`badge ${change.quantity_change > 0 ? 'badge-normal' : change.quantity_change < 0 && change.change_type === '损耗' ? 'badge-alert' : 'badge-info'}`}>
                                {change.change_type}
                              </span>
                            </td>
                            <td style={{ color: change.quantity_change > 0 ? '#28a745' : '#dc3545' }}>
                              <strong>{change.quantity_change > 0 ? '+' : ''}{change.quantity_change}</strong>
                            </td>
                            <td>{change.previous_quantity}</td>
                            <td><strong>{change.new_quantity}</strong></td>
                            <td>{change.reason}</td>
                            <td>{change.performed_by}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab.value === 'alerts' && (
            <>
              <div class="stats-grid">
                <div class="stat-card danger">
                  <div class="stat-value">{alerts.value.filter(a => a.severity === 'critical' && !a.acknowledged).length}</div>
                  <div class="stat-label">紧急告警</div>
                </div>
                <div class="stat-card warning">
                  <div class="stat-value">{alerts.value.filter(a => a.severity === 'warning' && !a.acknowledged).length}</div>
                  <div class="stat-label">警告</div>
                </div>
                <div class="stat-card info">
                  <div class="stat-value">{alerts.value.filter(a => a.severity === 'info' && !a.acknowledged).length}</div>
                  <div class="stat-label">提示信息</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">{alerts.value.filter(a => a.acknowledged).length}</div>
                  <div class="stat-label">已处理</div>
                </div>
              </div>

              <div class="card">
                <div class="card-header">
                  <h2 class="card-title">未处理告警</h2>
                </div>
                {alerts.value.filter(a => !a.acknowledged).length === 0 ? (
                  <div class="empty-state">
                    <div class="empty-icon">✅</div>
                    <p>暂无未处理告警</p>
                  </div>
                ) : (
                  alerts.value.filter(a => !a.acknowledged).map(alert => (
                    <div key={alert.id} class={`alert-item ${alert.severity}`}>
                      <div class="alert-header">
                        <span class="alert-title">
                          <span class={`badge ${getSeverityBadgeClass(alert.severity)}`}>
                            {alert.severity === 'critical' ? '紧急' : alert.severity === 'warning' ? '警告' : '提示'}
                          </span>
                          {' '}{alert.batch_number} - {alert.tea_type_name}
                        </span>
                        <span class="alert-time">{new Date(alert.created_at).toLocaleString('zh-CN')}</span>
                      </div>
                      <p class="alert-message">{alert.message}</p>
                      <p style="font-size: 0.8rem; margin-top: 0.5rem;">
                        位置: {alert.location_name} | 当前湿度: {alert.humidity_value}% | 阈值: {alert.threshold}%
                      </p>
                      <div style="margin-top: 0.75rem;">
                        <button
                          class="btn btn-sm btn-primary"
                          onClick$={() => acknowledgeAlert(alert.id)}
                        >
                          ✓ 确认处理
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div class="card">
                <div class="card-header">
                  <h2 class="card-title">湿度历史趋势</h2>
                  <div class="time-range-selector">
                    {[7, 14, 30].map(days => (
                      <button
                        key={days}
                        class={`time-btn ${timeRange.value === days ? 'active' : ''}`}
                        onClick$={() => timeRange.value = days}
                      >
                        最近{days}天
                      </button>
                    ))}
                  </div>
                </div>
                <div style="height: 300px;">
                  <canvas id="humidityChart"></canvas>
                </div>
              </div>
            </>
          )}

          {activeTab.value === 'statistics' && (
            <>
              <div class="stats-grid">
                <div class="stat-card">
                  <div class="stat-value">{statistics.value?.totalQuantity || 0}</div>
                  <div class="stat-label">总库存量 (饼)</div>
                </div>
                <div class="stat-card danger">
                  <div class="stat-value">{statistics.value?.lossStats?.total_loss_quantity || 0}</div>
                  <div class="stat-label">累计损耗量</div>
                </div>
                <div class="stat-card warning">
                  <div class="stat-value">¥{((statistics.value?.lossStats?.total_loss_value || 0) as number).toLocaleString()}</div>
                  <div class="stat-label">累计损耗金额</div>
                </div>
                <div class="stat-card info">
                  <div class="stat-value">{statistics.value?.replenishmentSuggestions?.length || 0}</div>
                  <div class="stat-label">待处理建议</div>
                </div>
              </div>

              <div class="charts-grid">
                <div class="chart-container">
                  <h3 class="chart-title">各茶类库存分布</h3>
                  <div style="height: 250px;">
                    <canvas id="categoryChart"></canvas>
                  </div>
                </div>
                <div class="chart-container">
                  <h3 class="chart-title">各库区湿度状态</h3>
                  <div style="height: 250px; overflow-y: auto;">
                    {statistics.value?.locationHumidityStats.map(loc => {
                      const status = loc.current_humidity < 40 || loc.current_humidity > 70 ? 'danger' :
                                     loc.current_humidity < 45 || loc.current_humidity > 65 ? 'warning' : 'normal';
                      return (
                        <div key={loc.id} style="padding: 0.75rem; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                          <div>
                            <div style="font-weight: 600;">{loc.name}</div>
                            <div style="font-size: 0.75rem; color: #666;">{loc.zone} · {loc.batch_count || 0} 个批次</div>
                          </div>
                          <div class="humidity-indicator">
                            <span class={`humidity-value ${status === 'danger' ? 'text-danger' : status === 'warning' ? 'text-warning' : ''}`}>
                              {loc.current_humidity}%
                            </span>
                            <div class="humidity-bar">
                              <div
                                class={`humidity-fill ${status}`}
                                style={{ width: `${Math.min(loc.current_humidity, 100)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div class="card">
                <div class="card-header">
                  <h2 class="card-title">💡 补货与处理建议</h2>
                </div>
                {!statistics.value?.replenishmentSuggestions?.length ? (
                  <div class="empty-state">
                    <div class="empty-icon">✅</div>
                    <p>暂无需要处理的建议</p>
                  </div>
                ) : (
                  statistics.value.replenishmentSuggestions.map((suggestion, idx) => {
                    const reasons = [];
                    if (suggestion.quantity < 50) reasons.push('库存不足50饼，建议补货');
                    if (suggestion.current_humidity < suggestion.ideal_min_humidity - 5) reasons.push('湿度过低，建议调整环境');
                    if (suggestion.current_humidity > suggestion.ideal_max_humidity + 5) reasons.push('湿度过高，建议立即转移或除湿');
                    const daysToExpiry = Math.ceil((new Date(suggestion.expiry_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    if (daysToExpiry < 180) reasons.push(`距离最佳饮用期还有${daysToExpiry}天，建议促销`);
                    
                    return (
                      <div key={idx} class="suggestion-card">
                        <div class="suggestion-title">
                          {suggestion.batch_number} - {suggestion.tea_type_name} ({suggestion.quantity}饼)
                        </div>
                        <div class="suggestion-reason">
                          <strong>存放位置：</strong>{suggestion.location_name}
                          <br />
                          <strong>当前湿度：</strong>{suggestion.current_humidity}%（理想：{suggestion.ideal_min_humidity}%-{suggestion.ideal_max_humidity}%）
                          <br />
                          <strong>建议：</strong>
                          <ul style="margin: 0.5rem 0 0 1.5rem; padding: 0;">
                            {reasons.map((r, i) => <li key={i}>{r}</li>)}
                          </ul>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </main>

      {showBatchModal.value && (
        <div class="modal-overlay" onClick$={() => showBatchModal.value = false}>
          <div class="modal" onClick$={e => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">➕ 新增批次</h3>
              <button class="modal-close" onClick$={() => showBatchModal.value = false}>×</button>
            </div>
            <div>
              <div class="form-group">
                <label class="form-label">批次号 *</label>
                <input
                  class="form-input"
                  type="text"
                  placeholder="例如：BATCH-2024-001"
                  value={newBatchForm.value.batchNumber}
                  onInput$={(e) => newBatchForm.value.batchNumber = (e.target as HTMLInputElement).value}
                />
              </div>
              <div class="form-group">
                <label class="form-label">茶类 *</label>
                <select
                  class="form-select"
                  value={newBatchForm.value.teaTypeId}
                  onChange$={(e) => newBatchForm.value.teaTypeId = (e.target as HTMLSelectElement).value}
                >
                  <option value="">请选择茶类</option>
                  {teaTypes.value.map(t => (
                    <option key={t.id} value={t.id.toString()}>{`${t.name} (${t.category})`}</option>
                  ))}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">存放位置 *</label>
                <select
                  class="form-select"
                  value={newBatchForm.value.locationId}
                  onChange$={(e) => newBatchForm.value.locationId = (e.target as HTMLSelectElement).value}
                >
                  <option value="">请选择存放位置</option>
                  {locations.value.map(l => (
                    <option key={l.id} value={l.id.toString()}>{`${l.name} (${l.zone}) - 当前湿度: ${l.current_humidity}%`}</option>
                  ))}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">数量 (饼) *</label>
                <input
                  class="form-input"
                  type="number"
                  placeholder="请输入数量"
                  value={newBatchForm.value.quantity}
                  onInput$={(e) => newBatchForm.value.quantity = (e.target as HTMLInputElement).value}
                />
              </div>
              <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div>
                  <label class="form-label">生产日期 *</label>
                  <input
                    class="form-input"
                    type="date"
                    value={newBatchForm.value.productionDate}
                    onInput$={(e) => newBatchForm.value.productionDate = (e.target as HTMLInputElement).value}
                  />
                </div>
                <div>
                  <label class="form-label">最佳饮用期限 *</label>
                  <input
                    class="form-input"
                    type="date"
                    value={newBatchForm.value.expiryDate}
                    onInput$={(e) => newBatchForm.value.expiryDate = (e.target as HTMLInputElement).value}
                  />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">备注</label>
                <textarea
                  class="form-textarea"
                  rows={3}
                  placeholder="请输入备注信息"
                  value={newBatchForm.value.notes}
                  onInput$={(e) => newBatchForm.value.notes = (e.target as HTMLTextAreaElement).value}
                />
              </div>
            </div>
            <div class="form-actions">
              <button class="btn btn-secondary" onClick$={() => showBatchModal.value = false}>取消</button>
              <button class="btn btn-primary" onClick$={createBatch}>创建批次</button>
            </div>
          </div>
        </div>
      )}

      {showChangeModal.value && (
        <div class="modal-overlay" onClick$={() => showChangeModal.value = false}>
          <div class="modal" onClick$={e => e.stopPropagation()}>
            <div class="modal-header">
              <h3 class="modal-title">📝 库存变更</h3>
              <button class="modal-close" onClick$={() => showChangeModal.value = false}>×</button>
            </div>
            <div>
              <div class="form-group">
                <label class="form-label">批次 *</label>
                <select
                  class="form-select"
                  value={changeForm.value.batchId}
                  onChange$={(e) => changeForm.value.batchId = (e.target as HTMLSelectElement).value}
                >
                  <option value="">请选择批次</option>
                  {batches.value.map(b => (
                    <option key={b.id} value={b.id.toString()}>{`${b.batch_number} - ${b.tea_type_name} (当前: ${b.quantity}饼)`}</option>
                  ))}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">变更类型 *</label>
                <select
                  class="form-select"
                  value={changeForm.value.changeType}
                  onChange$={(e) => changeForm.value.changeType = (e.target as HTMLSelectElement).value}
                >
                  <option value="入库">入库</option>
                  <option value="出库">出库</option>
                  <option value="损耗">损耗</option>
                  <option value="转移">位置转移</option>
                  <option value="盘点">盘点调整</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">变更数量 (饼) *</label>
                <input
                  class="form-input"
                  type="number"
                  placeholder="正数为增加，负数为减少"
                  value={changeForm.value.quantityChange}
                  onInput$={(e) => changeForm.value.quantityChange = (e.target as HTMLInputElement).value}
                />
              </div>
              <div class="form-group">
                <label class="form-label">原因</label>
                <input
                  class="form-input"
                  type="text"
                  placeholder="请输入变更原因"
                  value={changeForm.value.reason}
                  onInput$={(e) => changeForm.value.reason = (e.target as HTMLInputElement).value}
                />
              </div>
              <div class="form-group">
                <label class="form-label">备注</label>
                <textarea
                  class="form-textarea"
                  rows={3}
                  placeholder="请输入备注信息"
                  value={changeForm.value.notes}
                  onInput$={(e) => changeForm.value.notes = (e.target as HTMLTextAreaElement).value}
                />
              </div>
            </div>
            <div class="form-actions">
              <button class="btn btn-secondary" onClick$={() => showChangeModal.value = false}>取消</button>
              <button class="btn btn-primary" onClick$={createInventoryChange}>确认变更</button>
            </div>
          </div>
        </div>
      )}

      {toast.value.show && (
        <div class={`toast ${toast.value.type}`}>
          {toast.value.message}
        </div>
      )}
    </>
  );
});
