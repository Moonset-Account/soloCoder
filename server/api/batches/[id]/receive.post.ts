import { db } from '../../../utils/database'
import dayjs from 'dayjs'

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')
    const body = await readBody(event)
    const { receivedQuantity, defectiveQuantity, location, operatorId } = body

    if (!receivedQuantity || receivedQuantity < 0) {
      return { success: false, message: '收货数量无效' }
    }

    const batch = db.prepare('SELECT * FROM batches WHERE id = ?').get(id) as any
    if (!batch) {
      return { success: false, message: '批次不存在' }
    }

    const transaction = db.transaction(() => {
      db.prepare(`
        UPDATE batches 
        SET received_quantity = ?, defective_quantity = ?, actual_arrival = ?, status = 'received', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(receivedQuantity, defectiveQuantity || 0, dayjs().format('YYYY-MM-DD'), id)

      db.prepare(`
        INSERT INTO logistics_nodes (batch_id, node_type, location, status, timestamp, operator, notes)
        VALUES (?, 'delivery', ?, 'completed', ?, ?, '入库完成')
      `).run(id, location || '仓库', dayjs().format('YYYY-MM-DD HH:mm:ss'), '操作员')

      const effectiveQuantity = receivedQuantity - (defectiveQuantity || 0)
      if (effectiveQuantity > 0) {
        db.prepare(`
          INSERT INTO inventory (product_id, batch_id, quantity, location)
          VALUES (?, ?, ?, ?)
        `).run(batch.product_id, id, effectiveQuantity, location || 'A01-01')

        db.prepare(`
          INSERT INTO inventory_records (product_id, batch_id, type, change_quantity, remaining_quantity, reason, operator_id)
          VALUES (?, ?, 'in', ?, ?, '入库', ?)
        `).run(batch.product_id, id, effectiveQuantity, effectiveQuantity, operatorId || 1)
      }

      if (defectiveQuantity && defectiveQuantity > 0) {
        db.prepare(`
          INSERT INTO inventory_records (product_id, batch_id, type, change_quantity, remaining_quantity, reason, operator_id)
          VALUES (?, ?, 'defective', -?, ?, '质检不合格', ?)
        `).run(batch.product_id, id, defectiveQuantity, effectiveQuantity, operatorId || 1)
      }
    })

    transaction()

    return { 
      success: true, 
      message: '入库成功'
    }
  } catch (error) {
    return { success: false, message: '入库操作失败' }
  }
})
