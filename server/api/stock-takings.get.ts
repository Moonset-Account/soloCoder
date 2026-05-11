import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const query = getQuery(event)
    const { productId, page, pageSize } = query

    const pageNum = parseInt(page as string) || 1
    const size = parseInt(pageSize as string) || 10
    const offset = (pageNum - 1) * size

    let whereSql = ' WHERE 1=1'
    const params: any[] = []

    if (productId) {
      whereSql += ' AND st.product_id = ?'
      params.push(productId)
    }

    const countSql = `SELECT COUNT(*) as total FROM stock_takings st ${whereSql}`
    const total = (db.prepare(countSql).get(...params) as any).total

    const dataSql = `
      SELECT st.*, p.sku, p.name as product_name, p.unit, b.batch_no, u.name as operator_name
      FROM stock_takings st
      JOIN products p ON st.product_id = p.id
      LEFT JOIN batches b ON st.batch_id = b.id
      LEFT JOIN users u ON st.operator_id = u.id
      ${whereSql}
      ORDER BY st.id DESC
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
    return { success: false, message: '获取盘点记录失败' }
  }
})
