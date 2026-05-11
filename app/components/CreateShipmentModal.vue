<script setup lang="ts">
import type { Sample } from '~/types'

const { currentUser } = useAuth()
const { error } = useNotification()

const props = defineProps<{
  open: boolean
  sampleId: number | null
}>()

const emit = defineEmits<{
  close: []
  success: []
}>()

const sample = ref<Sample | null>(null)
const loading = ref(false)

const form = ref({
  tracking_number: '',
  courier: 'DHL',
  sender_address: '',
  receiver_address: '',
  receiver_contact: '',
  shipping_date: new Date().toISOString().split('T')[0],
  expected_delivery_date: '',
  notes: ''
})

const errors = ref<Record<string, string>>({})
const submitting = ref(false)

watch(
  () => [props.open, props.sampleId],
  async ([isOpen, id]) => {
    if (isOpen && id) {
      loading.value = true
      try {
        const response = await $fetch(`/api/samples/${id}`)
        if (response.success) {
          sample.value = response.data as Sample
        }
      } catch (e) {
        error('获取样品信息失败')
      } finally {
        loading.value = false
      }
    }
  }
)

const validate = () => {
  errors.value = {}
  
  if (!form.value.tracking_number.trim()) errors.value.tracking_number = '请输入运单号'
  if (!form.value.sender_address.trim()) errors.value.sender_address = '请输入发件地址'
  if (!form.value.receiver_address.trim()) errors.value.receiver_address = '请输入收件地址'
  if (!form.value.receiver_contact.trim()) errors.value.receiver_contact = '请输入收件人联系方式'
  if (!form.value.shipping_date) errors.value.shipping_date = '请选择发货日期'
  
  return Object.keys(errors.value).length === 0
}

const handleSubmit = async () => {
  if (!validate() || !props.sampleId) return
  
  submitting.value = true
  try {
    const response = await $fetch('/api/shipments', {
      method: 'POST',
      body: {
        ...form.value,
        sample_id: props.sampleId,
        created_by: currentUser.value?.id
      }
    })
    
    if (response.success) {
      emit('success')
      form.value = {
        tracking_number: '',
        courier: 'DHL',
        sender_address: '',
        receiver_address: '',
        receiver_contact: '',
        shipping_date: new Date().toISOString().split('T')[0],
        expected_delivery_date: '',
        notes: ''
      }
    } else {
      error(response.error || '创建失败')
    }
  } catch (e) {
    error('创建物流信息失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3 style="font-weight: 600; margin: 0;">🚚 安排发货</h3>
          <button class="btn btn-outline btn-sm" @click="emit('close')">✕</button>
        </div>
        
        <div class="modal-body">
          <div v-if="loading" style="display: flex; justify-content: center; padding: 2rem;">
            <div class="loading-spinner"></div>
          </div>

          <div v-else>
            <div v-if="sample" style="padding: 1rem; background-color: #f0f9ff; border-radius: 0.5rem; margin-bottom: 1.5rem;">
              <p style="margin: 0; font-size: 0.875rem;">
                <strong>样品：</strong>{{ sample.sample_code }} - {{ sample.sample_name }}
              </p>
              <p style="margin: 0.25rem 0 0 0; font-size: 0.75rem; color: #6b7280;">
                客户：{{ sample.customer_name }} ({{ sample.country }})
              </p>
            </div>

            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
              <div class="form-group">
                <label class="form-label">运单号 <span style="color: #dc2626;">*</span></label>
                <input
                  v-model="form.tracking_number"
                  type="text"
                  class="form-input"
                  :class="{ 'border-red-500': errors.tracking_number }"
                  placeholder="请输入运单号"
                />
                <p v-if="errors.tracking_number" class="form-error">{{ errors.tracking_number }}</p>
              </div>

              <div class="form-group">
                <label class="form-label">快递公司</label>
                <select v-model="form.courier" class="form-select">
                  <option v-for="courier in COURIERS" :key="courier" :value="courier">{{ courier }}</option>
                </select>
              </div>

              <div class="form-group" style="grid-column: span 2;">
                <label class="form-label">发件地址 <span style="color: #dc2626;">*</span></label>
                <input
                  v-model="form.sender_address"
                  type="text"
                  class="form-input"
                  :class="{ 'border-red-500': errors.sender_address }"
                  placeholder="请输入详细发件地址"
                />
                <p v-if="errors.sender_address" class="form-error">{{ errors.sender_address }}</p>
              </div>

              <div class="form-group" style="grid-column: span 2;">
                <label class="form-label">收件地址 <span style="color: #dc2626;">*</span></label>
                <input
                  v-model="form.receiver_address"
                  type="text"
                  class="form-input"
                  :class="{ 'border-red-500': errors.receiver_address }"
                  placeholder="请输入详细收件地址"
                />
                <p v-if="errors.receiver_address" class="form-error">{{ errors.receiver_address }}</p>
              </div>

              <div class="form-group">
                <label class="form-label">收件人联系方式 <span style="color: #dc2626;">*</span></label>
                <input
                  v-model="form.receiver_contact"
                  type="text"
                  class="form-input"
                  :class="{ 'border-red-500': errors.receiver_contact }"
                  placeholder="姓名 + 电话"
                />
                <p v-if="errors.receiver_contact" class="form-error">{{ errors.receiver_contact }}</p>
              </div>

              <div class="form-group">
                <label class="form-label">发货日期 <span style="color: #dc2626;">*</span></label>
                <input
                  v-model="form.shipping_date"
                  type="date"
                  class="form-input"
                  :class="{ 'border-red-500': errors.shipping_date }"
                />
                <p v-if="errors.shipping_date" class="form-error">{{ errors.shipping_date }}</p>
              </div>

              <div class="form-group">
                <label class="form-label">预计送达日期</label>
                <input
                  v-model="form.expected_delivery_date"
                  type="date"
                  class="form-input"
                />
              </div>

              <div class="form-group" style="grid-column: span 2;">
                <label class="form-label">备注</label>
                <textarea
                  v-model="form.notes"
                  class="form-textarea"
                  placeholder="特殊要求或注意事项（可选）"
                  rows="2"
                ></textarea>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline" @click="emit('close')">取消</button>
          <button
            class="btn btn-primary"
            :disabled="submitting || !sample"
            @click="handleSubmit"
          >
            <span v-if="submitting" class="loading-spinner" style="margin-right: 0.5rem;"></span>
            {{ submitting ? '提交中...' : '确认发货' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
