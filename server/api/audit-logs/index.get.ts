import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { shipment_id, action, page = 1, limit = 50 } = query

  let whereClause = 'WHERE 1=1'
  const params: any[] = []

  if (shipment_id) {
    whereClause += ' AND shipment_id = ?'
    params.push(shipment_id)
  }

  if (action) {
    whereClause += ' AND action = ?'
    params.push(action)
  }

  const offset = (Number(page) - 1) * Number(limit)

  const logs = db.prepare(`
    SELECT * FROM audit_logs
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset)

  const { total } = db.prepare(`
    SELECT COUNT(*) as total FROM audit_logs ${whereClause}
  `).get(...params)

  return {
    data: logs,
    total,
    page: Number(page),
    limit: Number(limit),
  }
})
