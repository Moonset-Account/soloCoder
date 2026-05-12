import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { status, has_exception, search, page = 1, limit = 20 } = query

  let whereClause = 'WHERE 1=1'
  const params: any[] = []

  if (status) {
    whereClause += ' AND status = ?'
    params.push(status)
  }

  if (has_exception === 'true') {
    whereClause += ' AND has_exception = 1'
  }

  if (search) {
    whereClause += ' AND (tracking_number LIKE ? OR order_number LIKE ? OR recipient_name LIKE ?)'
    const searchTerm = `%${search}%`
    params.push(searchTerm, searchTerm, searchTerm)
  }

  const offset = (Number(page) - 1) * Number(limit)

  const shipments = db.prepare(`
    SELECT * FROM shipments
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset)

  const { total } = db.prepare(`
    SELECT COUNT(*) as total FROM shipments ${whereClause}
  `).get(...params)

  return {
    data: shipments,
    total,
    page: Number(page),
    limit: Number(limit),
  }
})
