import { db } from '../utils/database'
import dayjs from 'dayjs'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { productId, quantity, supplier, originCountry, expectedArrival } = body

    if (!productId || !quantity || !supplier || !originCountry) {
      return { success: false, message: '缺少必要参数' }
    }

    const batchNo = `BATCH${dayjs().format('YYYYMMDD')}${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`

    const result = db.prepare(`
      INSERT INTO batches (batch_no, product_id, quantity, supplier, origin_country, expected_arrival, status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `).run(batchNo, productId, quantity, supplier, originCountry, expectedArrival)

    const initialNode = db.prepare(`
      INSERT INTO logistics_nodes (batch_id, node_type, location, status, notes)
      VALUES (?, 'created', '创建批次', 'completed', '批次创建成功')
    `).run(result.lastInsertRowid, 'created', '创建批次', 'completed', '批次创建成功')

    return { 
      success: true, 
      message: '批次创建成功',
      data: { id: result.lastInsertRowid, batchNo }
    }
  } catch (error) {
    return { success: false, message: '创建批次失败' }
  }
})
