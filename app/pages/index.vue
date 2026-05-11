<template>
  <div>
    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ totalProducts }}</div>
            <div class="stat-label">产品总数</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ totalBatches }}</div>
            <div class="stat-label">批次总数</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ totalInventory }}</div>
            <div class="stat-label">当前库存</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ lowStockCount }}</div>
            <div class="stat-label">低库存预警</div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg-grid-cols-2 gap-6">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">最近批次</h3>
            <router-link to="/batches" class="btn btn-sm btn-outline">查看全部</router-link>
          </div>

          <div v-if="!recentBatches.length" class="empty-state">
            <p>暂无批次数据</p>
          </div>

          <div v-else class="table-container">
            <table>
              <thead>
                <tr>
                  <th>批次号</th>
                  <th>产品</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="batch in recentBatches" :key="batch.id">
                  <td>
                    <router-link :to="'/batches/' + batch.id" class="text-primary">
                      {{ batch.batch_no }}
                    </router-link>
                  </td>
                  <td>{{ batch.product_name }}</td>
                  <td>
                    <span class="badge">{{ getStatusText(batch.status) }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">最近库存变更</h3>
            <router-link to="/inventory-records" class="btn btn-sm btn-outline">查看全部</router-link>
          </div>

          <div v-if="!recentRecords.length" class="empty-state">
            <p>暂无库存变更记录</p>
          </div>

          <div v-else class="table-container">
            <table>
              <thead>
                <tr>
                  <th>类型</th>
                  <th>产品</th>
                  <th>变化量</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="record in recentRecords" :key="record.id">
                  <td>
                    <span class="badge">{{ getRecordTypeText(record.type) }}</span>
                  </td>
                  <td>{{ record.product_name }}</td>
                  <td :class="record.change_quantity > 0 ? 'text-success' : 'text-danger'">
                    {{ record.change_quantity > 0 ? '+' : '' }}{{ record.change_quantity }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const loading = ref(true)
const totalProducts = ref(0)
const totalBatches = ref(0)
const totalInventory = ref(0)
const lowStockCount = ref(0)
const recentBatches = ref([])
const recentRecords = ref([])
const inventoryByProduct = ref([])

const getStatusText = (status) => {
  const statusMap = {
    'pending': '待发货',
    'in_transit': '运输中',
    'customs': '清关中',
    'received': '已入库',
    'abnormal': '异常',
    'delayed': '延误'
  }
  return statusMap[status] || status
}

const getRecordTypeText = (type) => {
  const typeMap = {
    'in': '入库',
    'out': '出库',
    'defective': '报废',
    'adjustment_in': '盘盈',
    'adjustment_out': '盘亏'
  }
  return typeMap[type] || type
}

const fetchData = async () => {
  try {
    loading.value = true
    const response = await $fetch('/api/dashboard')
    if (response.success) {
      const data = response.data
      totalProducts.value = data.totalProducts || 0
      totalBatches.value = data.totalBatches || 0
      totalInventory.value = data.totalInventory || 0
      recentBatches.value = data.recentBatches || []
      recentRecords.value = data.recentRecords || []
      inventoryByProduct.value = data.inventoryByProduct || []
      lowStockCount.value = inventoryByProduct.value.filter(
        (item) => item.current_stock < item.safety_stock
      ).length
    }
  } catch (error) {
    console.error('获取仪表盘数据失败:', error)
  } finally {
    loading.value = false
  }
}

fetchData()
</script>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

@media (max-width: 1024px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

.stat-card {
  background: var(--card-bg);
  border-radius: 12px;
  padding: 20px;
  border: 1px solid var(--border-color);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-bottom: 12px;
}

.stat-icon-blue {
  background: rgba(59, 130, 246, 0.1);
}

.stat-icon-green {
  background: rgba(16, 185, 129, 0.1);
}

.stat-icon-orange {
  background: rgba(245, 158, 11, 0.1);
}

.stat-icon-red {
  background: rgba(239, 68, 68, 0.1);
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 14px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.grid {
  display: grid;
}

.grid-cols-1 {
  grid-template-columns: repeat(1, 1fr);
}

.gap-6 {
  gap: 24px;
}

@media (min-width: 1024px) {
  .lg-grid-cols-2 {
    grid-template-columns: repeat(2, 1fr);
  }
}

.text-primary {
  color: var(--primary-color);
  text-decoration: none;
}

.text-primary:hover {
  text-decoration: underline;
}

.text-danger {
  color: var(--danger-color);
  font-weight: 600;
}

.text-success {
  color: var(--success-color);
  font-weight: 600;
}
</style>
