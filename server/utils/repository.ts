import type { ProductSpec, Order, PrintTask, DailyStats, OrderStatus, PrintStatus } from '~/types'
import useDatabase from './database'

function nowISO(): string {
  return new Date().toISOString()
}

function generateOrderNo(): string {
  const date = new Date()
  const dateStr = date.getFullYear().toString() + 
    (date.getMonth() + 1).toString().padStart(2, '0') + 
    date.getDate().toString().padStart(2, '0')
  const random = Math.floor(Math.random() * 90000) + 10000
  return `WH${dateStr}${random}`
}

function mapToProductSpec(row: any): ProductSpec {
  return {
    id: row.id,
    name: row.name,
    variety: row.variety,
    specName: row.spec_name,
    unitWeight: row.unit_weight,
    packageCount: row.package_count,
    unitPrice: row.unit_price,
    description: row.description,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function mapToOrder(row: any): Order {
  return {
    id: row.id,
    orderNo: row.order_no,
    specId: row.spec_id,
    specName: row.spec_name,
    spec: row.spec ? mapToProductSpec(row.spec) : {} as ProductSpec,
    totalWeight: row.total_weight,
    calculatedCount: row.calculated_count,
    actualCount: row.actual_count,
    deviation: row.deviation,
    unitPrice: row.unit_price,
    totalAmount: row.total_amount,
    status: row.status,
    operatorId: row.operator_id,
    operatorName: row.operator_name,
    lockedAt: row.locked_at,
    printedAt: row.printed_at,
    completedAt: row.completed_at,
    exceptionReason: row.exception_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function mapToPrintTask(row: any): PrintTask {
  return {
    id: row.id,
    orderId: row.order_id,
    orderNo: row.order_no,
    printCount: row.print_count,
    reprintCount: row.reprint_count,
    lastPrintedAt: row.last_printed_at,
    status: row.status,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    order: row.order ? mapToOrder(row.order) : {} as Order
  }
}

export function createProductSpec(data: Omit<ProductSpec, 'id' | 'createdAt' | 'updatedAt'>): ProductSpec {
  const db = useDatabase()
  const now = nowISO()
  
  const stmt = db.prepare(`
    INSERT INTO product_specs (name, variety, spec_name, unit_weight, package_count, unit_price, description, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  
  const result = stmt.run(
    data.name, data.variety, data.specName, data.unitWeight,
    data.packageCount, data.unitPrice, data.description,
    data.isActive ? 1 : 0, now, now
  )
  
  const row = db.prepare('SELECT * FROM product_specs WHERE id = ?').get(result.lastInsertRowid)
  return mapToProductSpec(row)
}

export function getProductSpecs(options: { activeOnly?: boolean } = {}): ProductSpec[] {
  const db = useDatabase()
  
  let sql = 'SELECT * FROM product_specs'
  const params: any[] = []
  
  if (options.activeOnly) {
    sql += ' WHERE is_active = 1'
  }
  
  sql += ' ORDER BY name, variety, spec_name'
  
  const rows = db.prepare(sql).all(...params)
  return rows.map(mapToProductSpec)
}

export function getProductSpecById(id: number): ProductSpec | null {
  const db = useDatabase()
  const row = db.prepare('SELECT * FROM product_specs WHERE id = ?').get(id)
  return row ? mapToProductSpec(row) : null
}

export function calculateOrderValues(spec: ProductSpec, totalWeight: number, actualCount?: number) {
  const calculatedCount = Math.round(totalWeight / spec.unitWeight)
  const finalCount = actualCount ?? calculatedCount
  const deviation = totalWeight - (finalCount * spec.unitWeight)
  const totalAmount = finalCount * spec.unitPrice
  
  return {
    calculatedCount,
    actualCount: finalCount,
    deviation,
    unitPrice: spec.unitPrice,
    totalAmount
  }
}

export function createOrder(
  spec: ProductSpec,
  totalWeight: number,
  actualCount: number | undefined,
  operatorId: number,
  operatorName: string
): Order {
  const db = useDatabase()
  const now = nowISO()
  const orderNo = generateOrderNo()
  
  const values = calculateOrderValues(spec, totalWeight, actualCount)
  
  const stmt = db.prepare(`
    INSERT INTO orders (
      order_no, spec_id, spec_name, total_weight, calculated_count,
      actual_count, deviation, unit_price, total_amount, status,
      operator_id, operator_name, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  
  const result = stmt.run(
    orderNo, spec.id, spec.specName, totalWeight,
    values.calculatedCount, values.actualCount, values.deviation,
    values.unitPrice, values.totalAmount, 'weighing',
    operatorId, operatorName, now, now
  )
  
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid)
  return mapToOrder(row)
}

export function getOrderById(id: number): Order | null {
  const db = useDatabase()
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
  return row ? mapToOrder(row) : null
}

export function getOrderByNo(orderNo: string): Order | null {
  const db = useDatabase()
  const row = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo)
  return row ? mapToOrder(row) : null
}

export function updateOrderStatus(id: number, status: OrderStatus, reason?: string): Order | null {
  const db = useDatabase()
  const now = nowISO()
  
  let sql = 'UPDATE orders SET status = ?, updated_at = ?'
  const params: any[] = [status, now]
  
  if (status === 'locked') {
    sql += ', locked_at = ?'
    params.push(now)
  } else if (status === 'printed') {
    sql += ', printed_at = ?'
    params.push(now)
  } else if (status === 'completed') {
    sql += ', completed_at = ?'
    params.push(now)
  } else if (status === 'exception') {
    sql += ', exception_reason = ?'
    params.push(reason || '异常')
  }
  
  sql += ' WHERE id = ?'
  params.push(id)
  
  db.prepare(sql).run(...params)
  return getOrderById(id)
}

export function listOrders(params: {
  status?: OrderStatus | OrderStatus[]
  dateFrom?: string
  dateTo?: string
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}): { items: Order[]; total: number } {
  const db = useDatabase()
  
  const baseSql = `
    FROM orders o
    LEFT JOIN product_specs ps ON o.spec_id = ps.id
  `
  
  let countSql = 'SELECT COUNT(*) as count' + baseSql
  let dataSql = `
    SELECT o.*, 
      ps.name as spec_name, ps.variety, ps.unit_weight, ps.package_count, ps.unit_price
  ` + baseSql
  
  const whereParts: string[] = []
  const whereParams: any[] = []
  
  if (params.status) {
    const statuses = Array.isArray(params.status) ? params.status : [params.status]
    const placeholders = statuses.map(() => '?').join(', ')
    whereParts.push(`o.status IN (${placeholders})`)
    whereParams.push(...statuses)
  }
  
  if (params.dateFrom) {
    whereParts.push('DATE(o.created_at) >= ?')
    whereParams.push(params.dateFrom)
  }
  
  if (params.dateTo) {
    whereParts.push('DATE(o.created_at) <= ?')
    whereParams.push(params.dateTo)
  }
  
  if (params.search) {
    whereParts.push('(o.order_no LIKE ? OR o.operator_name LIKE ? OR ps.name LIKE ?)')
    const searchValue = `%${params.search}%`
    whereParams.push(searchValue, searchValue, searchValue)
  }
  
  if (whereParts.length > 0) {
    const whereClause = ' WHERE ' + whereParts.join(' AND ')
    countSql += whereClause
    dataSql += whereClause
  }
  
  const allowedSortFields = ['id', 'order_no', 'created_at', 'updated_at', 'total_weight', 'actual_count', 'total_amount']
  const sortBy = allowedSortFields.includes(params.sortBy || '') ? params.sortBy : 'created_at'
  const sortOrder = params.sortOrder === 'asc' ? 'ASC' : 'DESC'
  dataSql += ` ORDER BY o.${sortBy} ${sortOrder}`
  
  const page = params.page || 1
  const pageSize = params.pageSize || 20
  dataSql += ` LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`
  
  const countResult = db.prepare(countSql).get(...whereParams) as { count: number }
  const rows = db.prepare(dataSql).all(...whereParams)
  
  return {
    items: rows.map(mapToOrder),
    total: countResult.count
  }
}

export function createPrintTask(orderId: number, orderNo: string): PrintTask {
  const db = useDatabase()
  const now = nowISO()
  
  const existing = db.prepare(
    'SELECT * FROM print_tasks WHERE order_id = ?'
  ).get(orderId)
  
  if (existing) {
    db.prepare(`
      UPDATE print_tasks 
      SET reprint_count = reprint_count + 1, status = 'pending', updated_at = ?
      WHERE order_id = ?
    `).run(now, orderId)
    
    const updated = db.prepare('SELECT * FROM print_tasks WHERE order_id = ?').get(orderId)
    return mapToPrintTask(updated)
  }
  
  const stmt = db.prepare(`
    INSERT INTO print_tasks (order_id, order_no, print_count, reprint_count, status, created_at, updated_at)
    VALUES (?, ?, 1, 0, 'pending', ?, ?)
  `)
  
  const result = stmt.run(orderId, orderNo, now, now)
  const row = db.prepare('SELECT * FROM print_tasks WHERE id = ?').get(result.lastInsertRowid)
  return mapToPrintTask(row)
}

export function getPrintTaskById(id: number): PrintTask | null {
  const db = useDatabase()
  const row = db.prepare(`
    SELECT pt.*, o.*
    FROM print_tasks pt
    JOIN orders o ON pt.order_id = o.id
    WHERE pt.id = ?
  `).get(id)
  return row ? mapToPrintTask(row) : null
}

export function listPrintTasks(params: {
  status?: PrintStatus | PrintStatus[]
  dateFrom?: string
  dateTo?: string
  page?: number
  pageSize?: number
}): { items: PrintTask[]; total: number } {
  const db = useDatabase()
  
  let countSql = 'SELECT COUNT(*) as count FROM print_tasks'
  let dataSql = `
    SELECT pt.*, 
      o.order_no as order_order_no, o.spec_id, o.spec_name, o.total_weight,
      o.actual_count, o.total_amount, o.status as order_status, o.operator_name
    FROM print_tasks pt
    LEFT JOIN orders o ON pt.order_id = o.id
  `
  
  const whereParts: string[] = []
  const whereParams: any[] = []
  
  if (params.status) {
    const statuses = Array.isArray(params.status) ? params.status : [params.status]
    const placeholders = statuses.map(() => '?').join(', ')
    whereParts.push(`pt.status IN (${placeholders})`)
    whereParams.push(...statuses)
  }
  
  if (params.dateFrom) {
    whereParts.push('DATE(pt.created_at) >= ?')
    whereParams.push(params.dateFrom)
  }
  
  if (params.dateTo) {
    whereParts.push('DATE(pt.created_at) <= ?')
    whereParams.push(params.dateTo)
  }
  
  if (whereParts.length > 0) {
    const whereClause = ' WHERE ' + whereParts.join(' AND ')
    countSql += whereClause
    dataSql += whereClause
  }
  
  dataSql += ' ORDER BY pt.created_at DESC'
  
  const page = params.page || 1
  const pageSize = params.pageSize || 20
  dataSql += ` LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`
  
  const countResult = db.prepare(countSql).get(...whereParams) as { count: number }
  const rows = db.prepare(dataSql).all(...whereParams)
  
  return {
    items: rows.map(row => ({
      id: row.id,
      orderId: row.order_id,
      orderNo: row.order_no,
      printCount: row.print_count,
      reprintCount: row.reprint_count,
      lastPrintedAt: row.last_printed_at,
      status: row.status,
      errorMessage: row.error_message,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      order: {
        id: row.order_id,
        orderNo: row.order_order_no,
        specId: row.spec_id,
        specName: row.spec_name,
        spec: {} as any,
        totalWeight: row.total_weight,
        calculatedCount: 0,
        actualCount: row.actual_count,
        deviation: 0,
        unitPrice: 0,
        totalAmount: row.total_amount,
        status: row.order_status,
        operatorId: 0,
        operatorName: row.operator_name,
        lockedAt: null,
        printedAt: null,
        completedAt: null,
        exceptionReason: null,
        createdAt: '',
        updatedAt: ''
      }
    })),
    total: countResult.count
  }
}

export function updatePrintTaskStatus(id: number, status: PrintStatus, errorMessage?: string): PrintTask | null {
  const db = useDatabase()
  const now = nowISO()
  
  let sql = 'UPDATE print_tasks SET status = ?, updated_at = ?'
  const params: any[] = [status, now]
  
  if (status === 'printed') {
    sql += ', last_printed_at = ?'
    params.push(now)
  }
  
  if (errorMessage) {
    sql += ', error_message = ?'
    params.push(errorMessage)
  }
  
  sql += ' WHERE id = ?'
  params.push(id)
  
  db.prepare(sql).run(...params)
  return getPrintTaskById(id)
}

export function getDailyStats(date?: string): DailyStats {
  const db = useDatabase()
  
  const targetDate = date || new Date().toISOString().split('T')[0]
  
  const stats = db.prepare(`
    SELECT 
      COUNT(*) as total_orders,
      COALESCE(SUM(total_weight), 0) as total_weight,
      COALESCE(SUM(total_amount), 0) as total_amount,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) as pending_count,
      COALESCE(SUM(CASE WHEN status = 'weighing' THEN 1 ELSE 0 END), 0) as weighing_count,
      COALESCE(SUM(CASE WHEN status = 'locked' THEN 1 ELSE 0 END), 0) as locked_count,
      COALESCE(SUM(CASE WHEN status = 'printed' THEN 1 ELSE 0 END), 0) as printed_count,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as completed_count,
      COALESCE(SUM(CASE WHEN status = 'exception' THEN 1 ELSE 0 END), 0) as exception_count
    FROM orders
    WHERE DATE(created_at) = ?
  `).get(targetDate) as any
  
  return {
    date: targetDate,
    totalOrders: stats.total_orders || 0,
    totalWeight: stats.total_weight || 0,
    totalAmount: stats.total_amount || 0,
    pendingCount: stats.pending_count || 0,
    weighingCount: stats.weighing_count || 0,
    lockedCount: stats.locked_count || 0,
    printedCount: stats.printed_count || 0,
    completedCount: stats.completed_count || 0,
    exceptionCount: stats.exception_count || 0
  }
}

export function batchUpdateOrdersStatus(ids: number[], status: OrderStatus): number {
  const db = useDatabase()
  const now = nowISO()
  
  if (ids.length === 0) return 0
  
  const placeholders = ids.map(() => '?').join(', ')
  let sql = `UPDATE orders SET status = ?, updated_at = ? WHERE id IN (${placeholders})`
  const params: any[] = [status, now, ...ids]
  
  if (status === 'locked') {
    sql = `UPDATE orders SET status = ?, updated_at = ?, locked_at = ? WHERE id IN (${placeholders})`
    params.splice(2, 0, now)
  }
  
  const result = db.prepare(sql).run(...params)
  return result.changes
}
