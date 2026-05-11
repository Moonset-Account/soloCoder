import { getDatabase } from '~/server/utils/database'
import type { Sample } from '~/types'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const body = await readBody(event)

  try {
    const {
      sample_name,
      customer_name,
      country,
      category,
      description,
      quantity,
      unit,
      weight,
      declared_value,
      sender,
      priority = 'normal',
      created_by
    } = body

    if (!sample_name || !customer_name || !country || !category || !sender || !created_by) {
      throw new Error('缺少必填字段')
    }

    const insertSample = db.prepare(`
      INSERT INTO samples (
        sample_code, sample_name, customer_name, country, category, description,
        quantity, unit, weight, declared_value, sender, status, priority, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `)

    const sampleCode = `SMP-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`

    const result = insertSample.run(
      sampleCode,
      sample_name,
      customer_name,
      country,
      category,
      description || '',
      parseInt(quantity) || 1,
      unit || 'PCS',
      weight ? parseFloat(weight) : null,
      declared_value ? parseFloat(declared_value) : null,
      sender,
      priority,
      parseInt(created_by)
    )

    const sampleId = result.lastInsertRowid as number

    db.prepare(`
      INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
      VALUES (?, '创建样品', NULL, 'pending', '创建样品记录', ?)
    `).run(sampleId, parseInt(created_by))

    const newSample = db.prepare(`
      SELECT s.*, u.name as creator_name
      FROM samples s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.id = ?
    `).get(sampleId) as Sample & { creator_name: string }

    return {
      success: true,
      data: newSample,
      message: '样品创建成功'
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '创建样品失败'
    }
  }
})
