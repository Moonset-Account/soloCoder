<template>
  <div>
    <div class="filter-bar">
      <div class="filter-item">
        <label class="filter-label">状态</label>
        <select v-model="filters.status" class="filter-select" @change="fetchBatches">
          <option value="">全部状态</option>
          <option value="pending">待发货</option>
          <option value="in_transit">运输中</option>
          <option value="customs">清关中</option>
          <option value="received">已入库</option>
          <option value="abnormal">异常</option>
        </select>
      </div>
      <div class="filter-item">
        <label class="filter-label">产品</label>
        <select v-model="filters.productId" class="filter-select" @change="fetchBatches">
          <option value="">全部产品</option>
          <option v-for="product in products" :key="product.id" :value="product.id">
            {{ product.sku }} - {{ product.name }}
          </option>
        </select>
      </div>
      <button class="btn btn-primary btn-sm" @click="fetchBatches">查询</button>
    </div>

    <div class="card mt-4">
      <div class="card-header">
        <h3 class="card-title">批次列表</h3>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="!batches.length" class="empty-state">
        <p>暂无批次数据</p>
      </div>

      <div v-else class="table-container">
        <table>
          <thead>
            <tr>
              <th>批次号</th>
              <th>产品</th>
              <th>SKU</th>
              <th>供应商</th>
              <th>订购数量</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="batch in batches" :key="batch.id">
              <td>
                <router-link :to="'/batches/' + batch.id" class="text-primary">
                  {{ batch.batch_no }}
                </router-link>
              </td>
              <td>{{ batch.product_name }}</td>
              <td>{{ batch.sku }}</td>
              <td>{{ batch.supplier }}</td>
              <td>{{ batch.quantity }}</td>
              <td>
                <span class="badge">{{ getStatusText(batch.status) }}</span>
              </td>
              <td>
                <router-link :to="'/batches/' + batch.id" class="btn btn-sm btn-outline">
                  详情
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
const loading = ref(true)
const batches = ref([])
const products = ref([])
const filters = ref({
  status: '',
  productId: ''
})

const getStatusText = (status) => {
  const statusMap = {
    'pending': '待发货',
    'in_transit': '运输中',
    'customs': '清关中',
    'received': '已入库',
    'abnormal': '异常'
  }
  return statusMap[status] || status
}

const fetchProducts = async () => {
  try {
    const response = await $fetch('/api/products')
    if (response.success) {
      products.value = response.data
    }
  } catch (error) {
    console.error('获取产品列表失败:', error)
  }
}

const fetchBatches = async () => {
  try {
    loading.value = true
    const query = {}
    if (filters.value.status) {
      query.status = filters.value.status
    }
    if (filters.value.productId) {
      query.productId = filters.value.productId
    }
    
    const response = await $fetch('/api/batches', {
      query: query
    })
    if (response.success) {
      batches.value = response.data.list || []
    }
  } catch (error) {
    console.error('获取批次列表失败:', error)
  } finally {
    loading.value = false
  }
}

fetchProducts()
fetchBatches()
</script>

<style scoped>
.filter-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.filter-select,
.filter-input {
  padding: 6px 12px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 13px;
}

.mt-4 {
  margin-top: 16px;
}

.text-primary {
  color: var(--primary-color);
  text-decoration: none;
}

.text-primary:hover {
  text-decoration: underline;
}
</style>
