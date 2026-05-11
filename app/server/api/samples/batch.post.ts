import { getDatabase } from '~/server/utils/database'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const body = await readBody(event)

  try {
    const { sample_ids, action, operated_by, target_status } = body

    if (!sample_ids || !sample_ids.length || !action || !operated_by) {
      throw new Error('缺少必填字段')
    }

    const task = db.prepare(`
      INSERT INTO task_queue (task_type, sample_ids, target_status, status, total, created_by)
      VALUES (?, ?, ?, 'processing', ?, ?)
    `).run(
      action,
      JSON.stringify(sample_ids),
      target_status || null,
      sample_ids.length,
      parseInt(operated_by)
    )

    const taskId = task.lastInsertRowid as number

    let successCount = 0
    let failCount = 0

    for (const sampleId of sample_ids) {
      try {
        const sample = db.prepare('SELECT * FROM samples WHERE id = ?').get(parseInt(sampleId))
        if (!sample) {
          failCount++
          continue
        }

        const sampleData = sample as { id: number; status: string; sample_code: string }

        if (action === 'batch_ship' && sampleData.status === 'pending') {
          db.prepare(`
            UPDATE samples SET status = 'shipped', updated_at = CURRENT_TIMESTAMP WHERE id = ?
          `).run(sampleData.id)

          db.prepare(`
            INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
            VALUES (?, '批量发货', 'pending', 'shipped', '批量操作安排发货', ?)
          `).run(sampleData.id, parseInt(operated_by))

          successCount++
        } else if (action === 'batch_complete' && sampleData.status === 'delivered') {
          db.prepare(`
            UPDATE samples SET status = 'completed', updated_at = CURRENT_TIMESTAMP WHERE id = ?
          `).run(sampleData.id)

          db.prepare(`
            INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
            VALUES (?, '批量完成', 'delivered', 'completed', '批量操作完成流程', ?)
          `).run(sampleData.id, parseInt(operated_by))

          successCount++
        } else if (action === 'batch_update_status' && target_status) {
          db.prepare(`
            UPDATE samples SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
          `).run(target_status, sampleData.id)

          db.prepare(`
            INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
            VALUES (?, '批量状态更新', ?, ?, '批量操作更新状态', ?)
          `).run(sampleData.id, sampleData.status, target_status, parseInt(operated_by))

          successCount++
        } else {
          failCount++
        }
      } catch {
        failCount++
      }

      const progress = Math.round(((successCount + failCount) / sample_ids.length) * 100)
      db.prepare(`
        UPDATE task_queue SET progress = ? WHERE id = ?
      `).run(progress, taskId)
    }

    const finalStatus = failCount === 0 ? 'completed' : 'completed'
    db.prepare(`
      UPDATE task_queue SET status = ?, progress = 100, completed_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(finalStatus, taskId)

    return {
      success: true,
      data: {
        task_id: taskId,
        success_count: successCount,
        fail_count: failCount
      },
      message: `批量操作完成：成功 ${successCount} 条，失败 ${failCount} 条`
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '批量操作失败'
    }
  }
})
