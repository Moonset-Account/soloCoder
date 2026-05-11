import { getDatabase } from '~/server/utils/database'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const shipmentId = getRouterParam(event, 'id')
  const body = await readBody(event)

  if (!shipmentId) {
    return {
      success: false,
      error: '缺少物流ID'
    }
  }

  try {
    const { node_type, location, description, occurred_at, operator } = body

    if (!node_type || !location || !description || !occurred_at) {
      throw new Error('缺少必填字段')
    }

    const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(parseInt(shipmentId))
    if (!shipment) {
      throw new Error('物流记录不存在')
    }

    const result = db.prepare(`
      INSERT INTO logistics_nodes (shipment_id, node_type, location, description, occurred_at, operator)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      parseInt(shipmentId),
      node_type,
      location,
      description,
      occurred_at,
      operator || null
    )

    if (node_type === 'delivered') {
      db.prepare(`
        UPDATE shipments SET status = 'delivered', actual_delivery_date = ? WHERE id = ?
      `).run(new Date().toISOString().split('T')[0], parseInt(shipmentId))

      db.prepare(`
        UPDATE samples SET status = 'delivered', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run((shipment as { sample_id: number }).sample_id)
    } else if (node_type === 'transit') {
      db.prepare(`
        UPDATE shipments SET status = 'in_transit' WHERE id = ?
      `).run(parseInt(shipmentId))

      db.prepare(`
        UPDATE samples SET status = 'in_transit', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run((shipment as { sample_id: number }).sample_id)
    } else if (node_type === 'exception') {
      db.prepare(`
        UPDATE samples SET status = 'review', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run((shipment as { sample_id: number }).sample_id)
    }

    return {
      success: true,
      data: {
        id: result.lastInsertRowid,
        message: '物流节点添加成功'
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '添加物流节点失败'
    }
  }
})
