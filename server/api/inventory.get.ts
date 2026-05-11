import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const query = getQuery(event)
    const { productId, batchId } = query

    let sql = `
      SELECT i.*, p.sku, p.name as product_name, p.category, p.unit, 
             p.safety_stock, p.max_stock, b.batch_no, b.status as batch_status
      FROM inventory i
      JOIN products p ON i.product_id = p.id
      JOIN batches b ON i.batch_id = b.id
      WHERE 1=1
    `
    const params: any[] = []

    if (productId) {
      sql += ' AND i.product_id = ?'
      params.push(productId)
    }

    if (batchId) {
      sql += ' AND i.batch_id = ?'
      params.push(batchId)
    }

    sql += ' ORDER BY i.id DESC'

    const inventory = db.prepare(sql).all(...params)

    return { success: true, data: inventory }
  } catch (error) {
    return { success: false, message: '获取库存列表失败' }
  }
})
