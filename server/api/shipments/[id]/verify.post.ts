import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const { operator = 'system', operatorRole = 'reviewer' } = body

  const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(id)
  if (!shipment) {
    throw createError({
      statusCode: 404,
      message: '货件不存在',
    })
  }

  db.prepare(`
    UPDATE shipments 
    SET status = 'verified', verified_by = ?, verified_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(operator, id)

  db.prepare(`
    INSERT INTO audit_logs (shipment_id, action, field_changed, old_value, new_value, operator, operator_role)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, 'verify', 'status', shipment.status, 'verified', operator, operatorRole)

  db.prepare(`
    INSERT INTO logistics_nodes (shipment_id, node_type, node_name, location, operator, happened_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, 'verified', '审核通过', '系统', operator, new Date().toISOString())

  return {
    success: true,
  }
})
