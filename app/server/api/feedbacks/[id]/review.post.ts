import { getDatabase } from '~/server/utils/database'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const feedbackId = getRouterParam(event, 'id')
  const body = await readBody(event)

  if (!feedbackId) {
    return {
      success: false,
      error: '缺少反馈ID'
    }
  }

  try {
    const { action, reviewed_by, review_note } = body

    if (!action || !reviewed_by) {
      throw new Error('缺少必填字段')
    }

    const feedback = db.prepare('SELECT * FROM feedbacks WHERE id = ?').get(parseInt(feedbackId))
    if (!feedback) {
      throw new Error('反馈记录不存在')
    }

    const sample = db.prepare('SELECT * FROM samples WHERE id = ?').get((feedback as { sample_id: number }).sample_id)
    if (!sample) {
      throw new Error('样品不存在')
    }

    const reviewStatus = action === 'approve' ? 'approved' : 'rejected'
    const newStatus = action === 'approve' ? 'completed' : 'returned'

    db.prepare(`
      UPDATE feedbacks 
      SET review_status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(reviewStatus, parseInt(reviewed_by), parseInt(feedbackId))

    db.prepare(`
      UPDATE samples SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(newStatus, (feedback as { sample_id: number }).sample_id)

    db.prepare(`
      INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
      VALUES (?, '审核处理', 'review', ?, ?, ?)
    `).run(
      (feedback as { sample_id: number }).sample_id,
      newStatus,
      `审核${action === 'approve' ? '通过' : '驳回'}${review_note ? `：${review_note}` : ''}`,
      parseInt(reviewed_by)
    )

    return {
      success: true,
      message: action === 'approve' ? '审核通过，流程完成' : '审核驳回，样品已标记为退回'
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '审核处理失败'
    }
  }
})
