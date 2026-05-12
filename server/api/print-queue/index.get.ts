import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { status, page = 1, limit = 50 } = query

  let whereClause = 'WHERE 1=1'
  const params: any[] = []

  if (status) {
    whereClause += ' AND print_queue.status = ?'
    params.push(status)
  }

  const offset = (Number(page) - 1) * Number(limit)

  const printQueue = db.prepare(`
    SELECT print_queue.*, shipments.tracking_number, shipments.recipient_name, shipments.cleaned_address
    FROM print_queue
    LEFT JOIN shipments ON print_queue.shipment_id = shipments.id
    ${whereClause}
    ORDER BY print_queue.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset)

  const { total } = db.prepare(`
    SELECT COUNT(*) as total FROM print_queue ${whereClause}
  `).get(...params)

  return {
    data: printQueue,
    total,
    page: Number(page),
    limit: Number(limit),
  }
})
