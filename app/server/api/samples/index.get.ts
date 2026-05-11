import { getDatabase } from '~/server/utils/database'
import type { Sample, SampleFilterParams, PaginationParams } from '~/types'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const query = getQuery(event)
  
  const {
    status,
    priority,
    country,
    category,
    search,
    dateFrom,
    dateTo,
    createdBy,
    page = 1,
    limit = 20,
    sort = 'created_at',
    order = 'desc'
  } = query as SampleFilterParams & PaginationParams

  const whereConditions: string[] = []
  const params: unknown[] = []

  if (status) {
    whereConditions.push('s.status = ?')
    params.push(status)
  }

  if (priority) {
    whereConditions.push('s.priority = ?')
    params.push(priority)
  }

  if (country) {
    whereConditions.push('s.country = ?')
    params.push(country)
  }

  if (category) {
    whereConditions.push('s.category = ?')
    params.push(category)
  }

  if (createdBy) {
    whereConditions.push('s.created_by = ?')
    params.push(parseInt(createdBy as string))
  }

  if (dateFrom) {
    whereConditions.push('s.created_at >= ?')
    params.push(dateFrom)
  }

  if (dateTo) {
    whereConditions.push('s.created_at <= ?')
    params.push(dateTo + ' 23:59:59')
  }

  if (search) {
    whereConditions.push(`(s.sample_code LIKE ? OR s.sample_name LIKE ? OR s.customer_name LIKE ?)`)
    const searchPattern = `%${search}%`
    params.push(searchPattern, searchPattern, searchPattern)
  }

  const whereClause = whereConditions.length > 0 
    ? 'WHERE ' + whereConditions.join(' AND ') 
    : ''

  const validSortFields = ['created_at', 'updated_at', 'sample_code', 'sample_name', 'status', 'priority']
  const safeSort = validSortFields.includes(sort as string) ? sort : 'created_at'
  const safeOrder = order === 'asc' ? 'ASC' : 'DESC'

  const offset = (parseInt(page as string) - 1) * parseInt(limit as string)

  const countQuery = `
    SELECT COUNT(*) as total 
    FROM samples s
    ${whereClause}
  `

  const dataQuery = `
    SELECT s.*, u.name as creator_name
    FROM samples s
    LEFT JOIN users u ON s.created_by = u.id
    ${whereClause}
    ORDER BY s.${safeSort} ${safeOrder}
    LIMIT ? OFFSET ?
  `

  const countResult = db.prepare(countQuery).get(...params) as { total: number }
  
  const samples = db.prepare(dataQuery).all(...params, parseInt(limit as string), offset) as (Sample & { creator_name: string })[]

  const sampleIds = samples.map(s => s.id)
  
  let shipmentsMap: Record<number, unknown[]> = {}
  if (sampleIds.length > 0) {
    const placeholders = sampleIds.map(() => '?').join(',')
    const shipments = db.prepare(`
      SELECT * FROM shipments WHERE sample_id IN (${placeholders}) ORDER BY shipping_date DESC
    `).all(...sampleIds) as unknown[]
    
    shipmentsMap = shipments.reduce((acc, shipment) => {
      const sh = shipment as { sample_id: number }
      if (!acc[sh.sample_id]) {
        acc[sh.sample_id] = []
      }
      acc[sh.sample_id].push(shipment)
      return acc
    }, {} as Record<number, unknown[]>)
  }

  const samplesWithShipments = samples.map(s => ({
    ...s,
    shipments: shipmentsMap[s.id] || []
  }))

  return {
    success: true,
    data: {
      items: samplesWithShipments,
      pagination: {
        total: countResult.total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        totalPages: Math.ceil(countResult.total / parseInt(limit as string))
      }
    }
  }
})
