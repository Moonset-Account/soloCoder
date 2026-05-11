<template>
  <div>
    <div class="filter-bar">
      <div class="filter-item">
        <label class="filter-label">产品</label>
        <select v-model="filters.productId" class="filter-select" @change="fetchRecords">
          <option value="">全部产品</option>
          <option v-for="product in products" :key="product.id" :value="product.id">
            {{ product.sku }} - {{ product.name }}
          </option>
        </select>
      </div>
      <div class="filter-item">
        <label class="filter-label">类型</label>
        <select v-model="filters.type" class="filter-select" @change="fetchRecords">
          <option value="">全部类型</option>
          <option value="in">入库</option>
          <option value="out">出库</option>
          <option value="defective">报废</option>
          <option value="adjustment_in">盘盈</option>
          <option value="adjustment_out">盘亏</option>
        </select>
      </div>
      <button class="btn btn-primary btn-sm" @click="fetchRecords">查询</button>
      <button class="btn btn-outline btn-sm" @click="resetFilters">重置</button>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 class="card-title">库存变更记录</h3>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="!records?.list?.length" class="empty-state">
        <div class="empty-state-icon">📝</div>
        <p>暂无库存变更记录</p>
      </div>

      <div v-else class="table-container">
        <table>
          <thead>
            <tr>
              <th>类型</th>
              <th>产品</th>
              <th>SKU</th>
              <th>批次号</th>
              <th>变化量</th>
              <th>剩余库存</th>
              <th>原因</th>
              <th>操作员</th>
              <th>时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in records.list" :key="record.id">
              <td>
                <span :class="['badge', getTypeBadgeClass(record.type)]">
                  {{ getTypeText(record.type) }}
                </span>
              </td>
              <td>{{ record.product_name }}</td>
              <td>{{ record.sku }}</td>
              <td>
                <router-link 
                  v-if="record.batch_no"
                  :to="`/batches/${record.batch_id}`" 
                  class="text-primary"
                >
                  {{ record.batch_no }}
                </router-link>
                <span v-else>-</span>
              </td>
              <td :class="record.change_quantity > 0 ? 'text-success' : 'text-danger'">
                {{ record.change_quantity > 0 ? '+' : '' }}{{ record.change_quantity }}
              </td>
              <td>{{ record.remaining_quantity }}</td>
              <td>{{ record.reason || '-' }}</td>
              <td>{{ record.operator_name || '-' }}</td>
              <td>{{ record.created_at }}</td>
            </tr>
          </tbody>
        </table>

        <div class="pagination">
          <button 
            class="pagination-btn" 
            :disabled="records.page <= 1"
            @click="changePage(records.page - 1)"
          >
            上一页
          </button>
          <span>第 {{ records.page }} 页 / 共 {{ Math.ceil(records.total / records.pageSize) }} 页</span>
          <button 
            class="pagination-btn" 
            :disabled="records.page >= Math.ceil(records.total / records.pageSize)"
            @click="changePage(records.page + 1)"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const loading = ref(false)
const records = ref<any>({ list: [], page: 1, pageSize: 20, total: 0 })
const products = ref<any[]>([])

const filters = ref({
  productId: '',
  type: ''
})

const getTypeText = (type: string) => {
  const typeMap: Record<string, string> = {
    'in': '入库',
    'out': '出库',
    'defective': '报废',
    'adjustment_in': '盘盈',
    'adjustment_out': '盘亏'
  }
  return typeMap[type] || type
}

const getTypeBadgeClass = (type: string) => {
  const classMap: Record<string, string> = {
    'in': 'badge-success',
    'out': 'badge-primary',
    'defective': 'badge-danger',
    'adjustment_in': 'badge-info',
    'adjustment_out': 'badge-warning'
  }
  return classMap[type] || 'badge-info'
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

const fetchRecords = async (page = 1) => {
  try {
    loading.value = true
    const params: any = {
      page,
      pageSize: 20
    }

    if (filters.value.productId) {
      params.productId = filters.value.productId
    }
    if (filters.value.type) {
      params.type = filters.value.type
    }

    const response = await $fetch('/api/inventory-records', { params })
    if (response.success) {
      records.value = response.data
    }
  } catch (error) {
    console.error('获取库存变更记录失败:', error)
  } finally {
    loading.value = false
  }
}

const resetFilters = () => {
  filters.value = {
    productId: '',
    type: ''
  }
  fetchRecords()
}

const changePage = (page: number) => {
  fetchRecords(page)
}

fetchProducts()
fetchRecords()
</script>

<style scoped>
.text-success {
  color: var(--success-color);
  font-weight: 500;
}

.text-danger {
  color: var(--danger-color);
  font-weight: 500;
}

.text-primary {
  color: var(--primary-color);
  text-decoration: none;
}

.text-primary:hover {
  text-decoration: underline;
}
</style>
