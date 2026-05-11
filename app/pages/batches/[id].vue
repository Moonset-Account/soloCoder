<template>
  <div>
    <div class="page-header">
      <router-link to="/batches" class="btn btn-outline btn-sm">
        &larr; 返回列表
      </router-link>
      <h1 class="page-title">{{ batch ? batch.batch_no : '' }}</h1>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else-if="!batch" class="empty-state">
      <p>批次不存在</p>
    </div>

    <div v-else>
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">基本信息</h3>
        </div>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">产品名称</span>
            <span class="info-value">{{ batch.product_name }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">SKU</span>
            <span class="info-value">{{ batch.sku }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">供应商</span>
            <span class="info-value">{{ batch.supplier }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">订购数量</span>
            <span class="info-value">{{ batch.quantity }}</span>
          </div>
        </div>
      </div>

      <div class="card mt-4">
        <div class="card-header">
          <h3 class="card-title">物流节点时间线</h3>
        </div>
        <div v-if="!batch.nodes || !batch.nodes.length" class="empty-state">
          <p>暂无物流节点信息</p>
        </div>
        <div v-else class="timeline">
          <div v-for="node in batch.nodes" :key="node.id" class="timeline-item">
            <div class="timeline-content">
              <div class="timeline-header">
                <h4>{{ node.node_type }}</h4>
              </div>
              <p class="timeline-location"> {{ node.location }}</p>
              <p v-if="node.notes" class="timeline-notes">{{ node.notes }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const loading = ref(true)
const batch = ref(null)

const fetchBatch = async () => {
  try {
    loading.value = true
    const response = await $fetch('/api/batches/' + route.params.id)
    if (response.success) {
      batch.value = response.data
    }
  } catch (error) {
    console.error('获取批次详情失败:', error)
  } finally {
    loading.value = false
  }
}

fetchBatch()
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  margin: 0;
}

.mt-4 {
  margin-top: 16px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.info-value {
  font-size: 14px;
  font-weight: 500;
}

.timeline {
  position: relative;
  padding-left: 30px;
}

.timeline::before {
  content: '';
  position: absolute;
  left: 12px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--border-color);
}

.timeline-item {
  position: relative;
  padding-bottom: 24px;
}

.timeline-item:last-child {
  padding-bottom: 0;
}

.timeline-content {
  background: #f8fafc;
  padding: 16px;
  border-radius: 8px;
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.timeline-header h4 {
  font-size: 14px;
  font-weight: 600;
  margin: 0;
}

.timeline-location {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.timeline-notes {
  font-size: 13px;
  padding: 8px;
  background: white;
  border-radius: 4px;
}
</style>
