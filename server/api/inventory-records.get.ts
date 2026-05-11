import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const query = getQuery(event)
    const { productId, type, page, pageSize } = query

    const pageNum = parseInt(page as string) || 1
    const size = parseInt(pageSize as string) || 20
    const offset = (pageNum - 1) * size

    let whereSql = ' WHERE 1=1'
    const params: any[] = []

    if (productId) {
      whereSql += ' AND ir.product_id = ?'
      params.push(productId)
    }

    if (type) {
      whereSql += ' AND ir.type = ?'
      params.push(type)
    }

    const countSql = `SELECT COUNT(*) as total FROM inventory_records ir ${whereSql}`
    const total = (db.prepare(countSql).get(...params) as any).total

    const dataSql = `
      SELECT ir.*, p.sku, p.name as product_name, p.unit, b.batch_no, u.name as operator_name
      FROM inventory_records ir
      JOIN products p ON ir.product_id = p.id
      LEFT JOIN batches b ON ir.batch_id = b.id
      LEFT JOIN users u ON ir.operator_id = u.id
      ${whereSql}
      ORDER BY ir.id DESC
      LIMIT ? OFFSET ?
    `
    const dataParams = [...params, size, offset]
    const records = db.prepare(dataSql).all(...dataParams)

    return { 
      success: true, 
      data: {
        list: records,
        total,
        page: pageNum,
        pageSize: size
      }
    }
  } catch (error) {
    return { success: false, message: '获取库存变更记录失败' }
  }
})
