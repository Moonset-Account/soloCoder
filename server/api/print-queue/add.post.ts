import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { shipmentIds, operator = 'system' } = body

  if (!shipmentIds || !Array.isArray(shipmentIds)) {
    throw createError({
      statusCode: 400,
      message: '无效的货件ID列表',
    })
  }

  const results = []
  const errors = []

  const insertPrintQueue = db.prepare(`
    INSERT OR IGNORE INTO print_queue (shipment_id, status, print_count)
    VALUES (?, 'pending', 0)
  `)

  for (const shipmentId of shipmentIds) {
    try {
      const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(shipmentId)
      if (!shipment) {
        errors.push({ shipmentId, error: '货件不存在' })
        continue
      }

      const result = insertPrintQueue.run(shipmentId)
      if (result.changes > 0) {
        results.push({ shipmentId, success: true })
      } else {
        results.push({ shipmentId, success: true, message: '已在队列中' })
      }
    } catch (error: any) {
      errors.push({ shipmentId, error: error.message })
    }
  }

  return {
    success: true,
    added: results.length,
    failed: errors.length,
    results,
    errors,
  }
})
