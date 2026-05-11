import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const query = getQuery(event)
    const { priority, status, productId } = query

    let whereSql = ' WHERE 1=1'
    const params: any[] = []

    if (priority) {
      whereSql += ' AND rs.priority = ?'
      params.push(priority)
    }

    if (status) {
      whereSql += ' AND rs.status = ?'
      params.push(status)
    }

    if (productId) {
      whereSql += ' AND rs.product_id = ?'
      params.push(productId)
    }

    const sql = `
      SELECT rs.*, p.sku, p.name as product_name, p.category, p.unit, 
             p.safety_stock, p.max_stock, p.unit_cost,
             (SELECT COALESCE(SUM(quantity), 0) FROM inventory WHERE product_id = p.id) as current_stock
      FROM replenishment_suggestions rs
      JOIN products p ON rs.product_id = p.id
      ${whereSql}
      ORDER BY 
        CASE rs.priority 
          WHEN 'high' THEN 1 
          WHEN 'medium' THEN 2 
          WHEN 'low' THEN 3 
        END,
        rs.id DESC
    `

    const suggestions = db.prepare(sql).all(...params)

    return { success: true, data: suggestions }
  } catch (error) {
    return { success: false, message: '获取补货建议失败' }
  }
})
