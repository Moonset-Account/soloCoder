import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const query = getQuery(event)
    const { category } = query

    let sql = 'SELECT * FROM products'
    const params: any[] = []

    if (category) {
      sql += ' WHERE category = ?'
      params.push(category)
    }

    sql += ' ORDER BY id DESC'

    const products = db.prepare(sql).all(...params)

    return { success: true, data: products }
  } catch (error) {
    return { success: false, message: '获取产品列表失败' }
  }
})
