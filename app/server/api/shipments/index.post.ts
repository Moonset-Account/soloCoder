import { getDatabase } from '~/server/utils/database'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const body = await readBody(event)

  try {
    const {
      sample_id,
      tracking_number,
      courier,
      sender_address,
      receiver_address,
      receiver_contact,
      shipping_date,
      expected_delivery_date,
      notes,
      created_by
    } = body

    if (!sample_id || !tracking_number || !courier || !sender_address || 
        !receiver_address || !receiver_contact || !shipping_date || !created_by) {
      throw new Error('缺少必填字段')
    }

    const sample = db.prepare('SELECT * FROM samples WHERE id = ?').get(parseInt(sample_id))
    if (!sample) {
      throw new Error('样品不存在')
    }

    const insertShipment = db.prepare(`
      INSERT INTO shipments (
        sample_id, tracking_number, courier, sender_address, receiver_address,
        receiver_contact, shipping_date, expected_delivery_date, status, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'shipped', ?, ?)
    `)

    const result = insertShipment.run(
      parseInt(sample_id),
      tracking_number,
      courier,
      sender_address,
      receiver_address,
      receiver_contact,
      shipping_date,
      expected_delivery_date || null,
      notes || '',
      parseInt(created_by)
    )

    const shipmentId = result.lastInsertRowid as number

    db.prepare(`
      INSERT INTO logistics_nodes (shipment_id, node_type, location, description, occurred_at, operator)
      VALUES (?, 'pickup', ?, '已安排发货', ?, ?)
    `).run(shipmentId, '中国', new Date().toISOString(), '系统')

    db.prepare(`
      UPDATE samples SET status = 'shipped', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(parseInt(sample_id))

    db.prepare(`
      INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
      VALUES (?, '安排发货', 'pending', 'shipped', '创建物流单号：' || ?, ?)
    `).run(parseInt(sample_id), tracking_number, parseInt(created_by))

    const newShipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(shipmentId)

    return {
      success: true,
      data: newShipment,
      message: '物流信息创建成功'
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '创建物流信息失败'
    }
  }
})
