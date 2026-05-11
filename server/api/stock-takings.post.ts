import { db } from '../utils/database'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { productId, batchId, expectedQuantity, actualQuantity, reason, operatorId } = body

    if (!productId || !expectedQuantity === undefined || !actualQuantity === undefined) {
      return { success: false, message: '缺少必要参数' }
    }

    const difference = actualQuantity - expectedQuantity

    const transaction = db.transaction(() => {
      db.prepare(`
        INSERT INTO stock_takings (product_id, batch_id, expected_quantity, actual_quantity, difference, reason, operator_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(productId, batchId, expectedQuantity, actualQuantity, difference, reason, operatorId || 1)

      if (difference !== 0) {
        const inventory = db.prepare(`
          SELECT * FROM inventory WHERE product_id = ? ${batchId ? 'AND batch_id = ?' : ''}
        `).get(productId, ...(batchId ? [batchId] : [])) as any

        if (inventory) {
          const newQuantity = inventory.quantity + difference
          if (newQuantity >= 0) {
            db.prepare(`
              UPDATE inventory 
              SET quantity = ?, updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `).run(newQuantity, inventory.id)

            db.prepare(`
              INSERT INTO inventory_records (product_id, batch_id, type, change_quantity, remaining_quantity, reason, operator_id)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(productId, batchId, difference > 0 ? 'adjustment_in' : 'adjustment_out', difference, newQuantity, '盘点调整', operatorId || 1)
          }
        }
      }
    })

    transaction()

    return { 
      success: true, 
      message: '盘点记录已保存'
    }
  } catch (error) {
    return { success: false, message: '盘点操作失败' }
  }
})
