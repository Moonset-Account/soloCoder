<script setup lang="ts">
const { currentUser, isAdmin } = useAuth()
const { error } = useNotification()

const props = defineProps<{
  open: boolean
  feedbackId: number | null
}>()

const emit = defineEmits<{
  close: []
  success: []
}>()

const submitting = ref(false)
const reviewNote = ref('')

const handleReview = async (action: 'approve' | 'reject') => {
  if (!props.feedbackId) return
  
  submitting.value = true
  try {
    const response = await $fetch(`/api/feedbacks/${props.feedbackId}/review`, {
      method: 'POST',
      body: {
        action,
        reviewed_by: currentUser.value?.id,
        review_note: reviewNote.value || undefined
      }
    })
    
    if (response.success) {
      reviewNote.value = ''
      emit('success')
    } else {
      error(response.error || '审核失败')
    }
  } catch (e) {
    error('审核处理失败')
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
          <h3 style="font-weight: 600; margin: 0;">🔍 审核处理</h3>
          <button class="btn btn-outline btn-sm" @click="emit('close')">✕</button>
        </div>
        
        <div class="modal-body">
          <div style="padding: 1rem; background-color: #fef3c7; border-radius: 0.5rem; margin-bottom: 1rem;">
            <p style="margin: 0; font-size: 0.875rem; color: #92400e;">
              ⚠️ 该样品签收存在异常，需要您进行审核处理
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">审核备注</label>
            <textarea
              v-model="reviewNote"
              class="form-textarea"
              placeholder="请输入审核备注（可选）"
              rows="3"
            ></textarea>
          </div>

          <p style="font-size: 0.875rem; color: #6b7280; margin: 0;">
            <strong>操作说明：</strong><br>
            • <strong>通过</strong>：确认签收状态，标记样品为已完成<br>
            • <strong>驳回</strong>：存在争议，标记样品为退回处理
          </p>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline" @click="emit('close')">取消</button>
          <button
            class="btn btn-danger"
            :disabled="submitting"
            @click="handleReview('reject')"
          >
            <span v-if="submitting" class="loading-spinner" style="margin-right: 0.5rem;"></span>
            驳回
          </button>
          <button
            class="btn btn-success"
            :disabled="submitting"
            @click="handleReview('approve')"
          >
            <span v-if="submitting" class="loading-spinner" style="margin-right: 0.5rem;"></span>
            通过
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
