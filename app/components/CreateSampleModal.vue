<script setup lang="ts">
const { currentUser } = useAuth()
const { error } = useNotification()

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
  success: []
}>()

const form = ref({
  sample_name: '',
  customer_name: '',
  country: '',
  category: '',
  description: '',
  quantity: 1,
  unit: 'PCS',
  weight: '',
  declared_value: '',
  sender: '',
  priority: 'normal' as 'low' | 'normal' | 'high' | 'urgent'
})

const errors = ref<Record<string, string>>({})
const submitting = ref(false)

const validate = () => {
  errors.value = {}
  
  if (!form.value.sample_name.trim()) errors.value.sample_name = '请输入样品名称'
  if (!form.value.customer_name.trim()) errors.value.customer_name = '请输入客户名称'
  if (!form.value.country.trim()) errors.value.country = '请输入目的国家'
  if (!form.value.category) errors.value.category = '请选择产品类别'
  if (!form.value.sender.trim()) errors.value.sender = '请输入发件人'
  
  return Object.keys(errors.value).length === 0
}

const handleSubmit = async () => {
  if (!validate()) return
  
  submitting.value = true
  try {
    const response = await $fetch('/api/samples', {
      method: 'POST',
      body: {
        ...form.value,
        weight: form.value.weight ? parseFloat(form.value.weight) : null,
        declared_value: form.value.declared_value ? parseFloat(form.value.declared_value) : null,
        created_by: currentUser.value?.id
      }
    })
    
    if (response.success) {
      emit('success')
      form.value = {
        sample_name: '',
        customer_name: '',
        country: '',
        category: '',
        description: '',
        quantity: 1,
        unit: 'PCS',
        weight: '',
        declared_value: '',
        sender: '',
        priority: 'normal'
      }
    } else {
      error(response.error || '创建失败')
    }
  } catch (e) {
    error('创建样品失败')
  } finally {
    submitting.value = false
  }
}

if (import.meta.client && currentUser.value) {
  form.value.sender = currentUser.value.name
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3 style="font-weight: 600; margin: 0;">📝 登记样品</h3>
          <button class="btn btn-outline btn-sm" @click="emit('close')">✕</button>
        </div>
        
        <div class="modal-body">
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
            <div class="form-group">
              <label class="form-label">样品名称 <span style="color: #dc2626;">*</span></label>
              <input
                v-model="form.sample_name"
                type="text"
                class="form-input"
                :class="{ 'border-red-500': errors.sample_name }"
                placeholder="请输入样品名称"
              />
              <p v-if="errors.sample_name" class="form-error">{{ errors.sample_name }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">客户名称 <span style="color: #dc2626;">*</span></label>
              <input
                v-model="form.customer_name"
                type="text"
                class="form-input"
                :class="{ 'border-red-500': errors.customer_name }"
                placeholder="请输入客户名称"
              />
              <p v-if="errors.customer_name" class="form-error">{{ errors.customer_name }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">目的国家 <span style="color: #dc2626;">*</span></label>
              <input
                v-model="form.country"
                type="text"
                class="form-input"
                :class="{ 'border-red-500': errors.country }"
                placeholder="例如：Germany, USA"
              />
              <p v-if="errors.country" class="form-error">{{ errors.country }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">产品类别 <span style="color: #dc2626;">*</span></label>
              <select
                v-model="form.category"
                class="form-select"
                :class="{ 'border-red-500': errors.category }"
              >
                <option value="">请选择类别</option>
                <option v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
              </select>
              <p v-if="errors.category" class="form-error">{{ errors.category }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">数量</label>
              <input
                v-model.number="form.quantity"
                type="number"
                min="1"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label class="form-label">单位</label>
              <select v-model="form.unit" class="form-select">
                <option value="PCS">PCS (个)</option>
                <option value="SET">SET (套)</option>
                <option value="KG">KG (公斤)</option>
                <option value="Yard">Yard (码)</option>
                <option value="Meter">Meter (米)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">重量 (KG)</label>
              <input
                v-model="form.weight"
                type="number"
                step="0.01"
                min="0"
                class="form-input"
                placeholder="请输入重量"
              />
            </div>

            <div class="form-group">
              <label class="form-label">申报价值 (USD)</label>
              <input
                v-model="form.declared_value"
                type="number"
                step="0.01"
                min="0"
                class="form-input"
                placeholder="请输入申报价值"
              />
            </div>

            <div class="form-group">
              <label class="form-label">发件人 <span style="color: #dc2626;">*</span></label>
              <input
                v-model="form.sender"
                type="text"
                class="form-input"
                :class="{ 'border-red-500': errors.sender }"
                placeholder="请输入发件人"
              />
              <p v-if="errors.sender" class="form-error">{{ errors.sender }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">优先级</label>
              <select v-model="form.priority" class="form-select">
                <option value="low">低</option>
                <option value="normal">普通</option>
                <option value="high">高</option>
                <option value="urgent">紧急</option>
              </select>
            </div>

            <div class="form-group" style="grid-column: span 2;">
              <label class="form-label">描述</label>
              <textarea
                v-model="form.description"
                class="form-textarea"
                placeholder="请输入样品描述（可选）"
                rows="3"
              ></textarea>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline" @click="emit('close')">取消</button>
          <button
            class="btn btn-primary"
            :disabled="submitting"
            @click="handleSubmit"
          >
            <span v-if="submitting" class="loading-spinner" style="margin-right: 0.5rem;"></span>
            {{ submitting ? '提交中...' : '创建样品' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
