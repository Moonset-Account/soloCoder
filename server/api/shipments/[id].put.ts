import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const { fields, operator = 'system', operatorRole = 'operator' } = body

  const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(id)
  if (!shipment) {
    throw createError({
      statusCode: 404,
      message: '货件不存在',
    })
  }

  const updateFields: string[] = []
  const updateValues: any[] = []
  const auditLogs: any[] = []

  for (const [key, value] of Object.entries(fields)) {
    if (key in shipment && shipment[key] !== value) {
      updateFields.push(`${key} = ?`)
      updateValues.push(value)
      auditLogs.push({
        shipment_id: id,
        action: 'update',
        field_changed: key,
        old_value: shipment[key],
        new_value: value,
        operator,
        operator_role: operatorRole,
      })
    }
  }

  if (updateFields.length > 0) {
    updateFields.push('updated_at = CURRENT_TIMESTAMP')
    updateValues.push(id)

    db.prepare(`
      UPDATE shipments SET ${updateFields.join(', ')} WHERE id = ?
    `).run(...updateValues)

    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (shipment_id, action, field_changed, old_value, new_value, operator, operator_role)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    for (const log of auditLogs) {
      insertAudit.run(
        log.shipment_id,
        log.action,
        log.field_changed,
        log.old_value,
        log.new_value,
        log.operator,
        log.operator_role
      )
    }
  }

  const updatedShipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(id)

  return {
    success: true,
    data: updatedShipment,
  }
})
