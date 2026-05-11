<template>
  <div>
    <div class="tabs">
      <button 
        class="tab-btn" 
        :class="{ 'tab-btn-active': activeTab === 'inventory' }"
        @click="activeTab = 'inventory'"
      >
        库存管理
      </button>
      <button 
        class="tab-btn" 
        :class="{ 'tab-btn-active': activeTab === 'stock-taking' }"
        @click="activeTab = 'stock-taking'"
      >
        盘点记录
      </button>
    </div>

    <div v-show="activeTab === 'inventory'">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">库存列表</h3>
        </div>

        <div v-if="inventoryLoading" class="loading">
          <div class="spinner"></div>
        </div>

        <div v-else-if="!inventory.length" class="empty-state">
          <p>暂无库存数据</p>
        </div>

        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>产品</th>
                <th>SKU</th>
                <th>批次号</th>
                <th>当前库存</th>
                <th>单位</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in inventory" :key="item.id">
                <td>{{ item.product_name }}</td>
                <td>{{ item.sku }}</td>
                <td>
                  <router-link :to="'/batches/' + item.batch_id" class="text-primary">
                    {{ item.batch_no }}
                  </router-link>
                </td>
                <td :class="item.quantity < 10 ? 'text-danger' : 'text-success'">
                  <strong>{{ item.quantity }}</strong>
                </td>
                <td>{{ item.unit }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-show="activeTab === 'stock-taking'">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">盘点记录</h3>
        </div>

        <div v-if="takingLoading" class="loading">
          <div class="spinner"></div>
        </div>

        <div v-else-if="!stockTakings.length" class="empty-state">
          <p>暂无盘点记录</p>
        </div>

        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>产品</th>
                <th>盘点数量</th>
                <th>差异数</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in stockTakings" :key="item.id">
                <td>{{ item.product_name }}</td>
                <td>{{ item.taken_quantity }}</td>
                <td :class="item.difference < 0 ? 'text-danger' : 'text-success'">
                  {{ item.difference > 0 ? '+' : '' }}{{ item.difference }}
                </td>
                <td>{{ item.notes || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const activeTab = ref('inventory')
const inventoryLoading = ref(true)
const takingLoading = ref(true)
const inventory = ref([])
const stockTakings = ref([])
const products = ref([])
const filters = ref({
  productId: ''
})

const fetchInventory = async () => {
  try {
    inventoryLoading.value = true
    const response = await $fetch('/api/inventory')
    if (response.success) {
      inventory.value = response.data
    }
  } catch (error) {
    console.error('获取库存列表失败:', error)
  } finally {
    inventoryLoading.value = false
  }
}

const fetchStockTakings = async () => {
  try {
    takingLoading.value = true
    const response = await $fetch('/api/stock-takings')
    if (response.success) {
      stockTakings.value = response.data
    }
  } catch (error) {
    console.error('获取盘点记录失败:', error)
  } finally {
    takingLoading.value = false
  }
}

fetchInventory()
fetchStockTakings()
</script>

<style scoped>
.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--border-color);
}

.tab-btn {
  padding: 10px 20px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}

.tab-btn-active {
  color: var(--primary-color);
  border-bottom-color: var(--primary-color);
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
