import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const query = getQuery(event)
    const { status, productId, keyword, page, pageSize } = query

    const pageNum = parseInt(page as string) || 1
    const size = parseInt(pageSize as string) || 10
    const offset = (pageNum - 1) * size

    let whereSql = ' WHERE 1=1'
    const params: any[] = []

    if (status) {
      whereSql += ' AND b.status = ?'
      params.push(status)
    }

    if (productId) {
      whereSql += ' AND b.product_id = ?'
      params.push(productId)
    }

    if (keyword) {
      whereSql += ' AND (b.batch_no LIKE ? OR p.name LIKE ?)'
      const likeKeyword = `%${keyword}%`
      params.push(likeKeyword, likeKeyword)
    }

    const countSql = `SELECT COUNT(*) as total FROM batches b ${whereSql}`
    const total = (db.prepare(countSql).get(...params) as any).total

    const dataSql = `
      SELECT b.*, p.sku, p.name as product_name, p.category, p.unit
      FROM batches b
      JOIN products p ON b.product_id = p.id
      ${whereSql}
      ORDER BY b.id DESC
      LIMIT ? OFFSET ?
    `
    const dataParams = [...params, size, offset]
    const batches = db.prepare(dataSql).all(...dataParams)

    return { 
      success: true, 
      data: {
        list: batches,
        total,
        page: pageNum,
        pageSize: size
      }
    }
  } catch (error) {
    return { success: false, message: '获取批次列表失败' }
  }
})
