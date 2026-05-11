<script setup lang="ts">
import type { Sample } from '~/types'

const { currentUser } = useAuth()
const { error } = useNotification()

const props = defineProps<{
  open: boolean
  sampleId: number | null
  shipmentId: number | null
}>()

const emit = defineEmits<{
  close: []
  success: []
}>()

const sample = ref<Sample | null>(null)
const loading = ref(false)

const form = ref({
  received_by: '',
  received_at: new Date().toISOString().split('T')[0],
  condition: 'good' as 'good' | 'minor_damage' | 'damaged' | 'lost',
  feedback_note: '',
  needs_review: false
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
  
  if (!form.value.received_by.trim()) errors.value.received_by = '请输入签收人'
  if (!form.value.received_at) errors.value.received_at = '请选择签收日期'
  
  return Object.keys(errors.value).length === 0
}

const handleSubmit = async () => {
  if (!validate() || !props.sampleId || !props.shipmentId) return
  
  submitting.value = true
  try {
    const response = await $fetch('/api/feedbacks', {
      method: 'POST',
      body: {
        ...form.value,
        sample_id: props.sampleId,
        shipment_id: props.shipmentId
      }
    })
    
    if (response.success) {
      emit('success')
      form.value = {
        received_by: '',
        received_at: new Date().toISOString().split('T')[0],
        condition: 'good',
        feedback_note: '',
        needs_review: false
      }
    } else {
      error(response.error || '提交失败')
    }
  } catch (e) {
    error('提交签收反馈失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal">
        <div class="modal-header">
          <h3 style="font-weight: 600; margin: 0;">✅ 登记签收</h3>
          <button class="btn btn-outline btn-sm" @click="emit('close')">✕</button>
        </div>
        
        <div class="modal-body">
          <div v-if="loading" style="display: flex; justify-content: center; padding: 2rem;">
            <div class="loading-spinner"></div>
          </div>

          <div v-else>
            <div v-if="sample" style="padding: 1rem; background-color: #ecfdf5; border-radius: 0.5rem; margin-bottom: 1.5rem;">
              <p style="margin: 0; font-size: 0.875rem;">
                <strong>样品：</strong>{{ sample.sample_code }} - {{ sample.sample_name }}
              </p>
              <p style="margin: 0.25rem 0 0 0; font-size: 0.75rem; color: #6b7280;">
                客户：{{ sample.customer_name }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">签收人 <span style="color: #dc2626;">*</span></label>
              <input
                v-model="form.received_by"
                type="text"
                class="form-input"
                :class="{ 'border-red-500': errors.received_by }"
                placeholder="请输入签收人姓名"
              />
              <p v-if="errors.received_by" class="form-error">{{ errors.received_by }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">签收日期 <span style="color: #dc2626;">*</span></label>
              <input
                v-model="form.received_at"
                type="date"
                class="form-input"
                :class="{ 'border-red-500': errors.received_at }"
              />
              <p v-if="errors.received_at" class="form-error">{{ errors.received_at }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">样品状态</label>
              <select v-model="form.condition" class="form-select">
                <option value="good">完好</option>
                <option value="minor_damage">轻微破损</option>
                <option value="damaged">严重破损</option>
                <option value="lost">丢失</option>
              </select>
            </div>

            <div v-if="form.condition !== 'good'" style="padding: 0.75rem; background-color: #fef3c7; border-radius: 0.375rem; margin-bottom: 1rem;">
              <p style="margin: 0; font-size: 0.875rem; color: #92400e;">
                ⚠️ 检测到异常状态，系统将自动标记为需要审核
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">反馈备注</label>
              <textarea
                v-model="form.feedback_note"
                class="form-textarea"
                placeholder="请输入签收反馈（可选）"
                rows="3"
              ></textarea>
            </div>

            <div class="checkbox-group" style="margin-top: 0.5rem;">
              <input
                v-model="form.needs_review"
                type="checkbox"
                id="needs-review"
              />
              <label for="needs-review">需要进一步审核（如有争议或特殊情况）</label>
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
            {{ submitting ? '提交中...' : '确认签收' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
