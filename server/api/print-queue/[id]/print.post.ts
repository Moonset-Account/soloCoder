import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const { operator = 'system', isReprint = false, reprintReason = '' } = body

  const queueItem = db.prepare('SELECT * FROM print_queue WHERE id = ?').get(id)
  if (!queueItem) {
    throw createError({
      statusCode: 404,
      message: '打印队列项不存在',
    })
  }

  db.prepare(`
    UPDATE print_queue 
    SET status = 'printed', print_count = print_count + 1, last_printed_at = CURRENT_TIMESTAMP, printed_by = ?
    WHERE id = ?
  `).run(operator, id)

  db.prepare(`
    UPDATE shipments 
    SET status = 'printed', updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(queueItem.shipment_id)

  if (isReprint && reprintReason) {
    db.prepare(`
      INSERT INTO reprint_records (shipment_id, reason, printed_by)
      VALUES (?, ?, ?)
    `).run(queueItem.shipment_id, reprintReason, operator)
  }

  db.prepare(`
    INSERT INTO logistics_nodes (shipment_id, node_type, node_name, location, operator, happened_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(queueItem.shipment_id, 'printed', isReprint ? '补打面单' : '面单打印', '系统', operator, new Date().toISOString())

  return {
    success: true,
  }
})
