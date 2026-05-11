import { getDatabase } from '~/server/utils/database'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const body = await readBody(event)

  try {
    const {
      sample_id,
      shipment_id,
      received_by,
      received_at,
      condition,
      feedback_note,
      needs_review
    } = body

    if (!sample_id || !shipment_id || !received_by || !received_at || !condition) {
      throw new Error('缺少必填字段')
    }

    const sample = db.prepare('SELECT * FROM samples WHERE id = ?').get(parseInt(sample_id))
    if (!sample) {
      throw new Error('样品不存在')
    }

    const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(parseInt(shipment_id))
    if (!shipment) {
      throw new Error('物流记录不存在')
    }

    const result = db.prepare(`
      INSERT INTO feedbacks (
        sample_id, shipment_id, received_by, received_at, condition,
        feedback_note, needs_review, review_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      parseInt(sample_id),
      parseInt(shipment_id),
      received_by,
      received_at,
      condition,
      feedback_note || '',
      needs_review ? 1 : 0
    )

    const needsReviewFlag = needs_review || condition !== 'good'
    
    if (needsReviewFlag) {
      db.prepare(`
        UPDATE samples SET status = 'review', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(parseInt(sample_id))

      db.prepare(`
        INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
        VALUES (?, '签收异常', ?, 'review', '客户反馈异常，需要审核', ?)
      `).run(parseInt(sample_id), (sample as { status: string }).status, 1)

      db.prepare(`
        INSERT INTO notifications (type, sample_id, title, message, is_read)
        VALUES ('review', ?, '样品需要审核', ?, 0)
      `).run(parseInt(sample_id), `样品 ${(sample as { sample_code: string }).sample_code} 签收异常，需要审核`)
    } else {
      db.prepare(`
        UPDATE samples SET status = 'completed', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(parseInt(sample_id))

      db.prepare(`
        INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
        VALUES (?, '签收确认', ?, 'completed', '客户确认签收，样品完好', ?)
      `).run(parseInt(sample_id), (sample as { status: string }).status, 1)
    }

    return {
      success: true,
      data: {
        id: result.lastInsertRowid,
        needs_review: needsReviewFlag
      },
      message: needsReviewFlag ? '签收反馈已提交，等待审核' : '签收反馈已提交，流程完成'
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '提交签收反馈失败'
    }
  }
})
