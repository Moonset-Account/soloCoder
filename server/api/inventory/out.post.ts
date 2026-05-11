import { db } from '../../utils/database'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { productId, batchId, quantity, reason, operatorId } = body

    if (!productId || !quantity || quantity <= 0) {
      return { success: false, message: '缺少必要参数或数量无效' }
    }

    const inventory = db.prepare(`
      SELECT * FROM inventory WHERE product_id = ? AND batch_id = ?
    `).get(productId, batchId) as any

    if (!inventory) {
      return { success: false, message: '库存记录不存在' }
    }

    if (inventory.quantity < quantity) {
      return { success: false, message: '库存不足' }
    }

    const transaction = db.transaction(() => {
      const newQuantity = inventory.quantity - quantity
      db.prepare(`
        UPDATE inventory 
        SET quantity = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(newQuantity, inventory.id)

      db.prepare(`
        INSERT INTO inventory_records (product_id, batch_id, type, change_quantity, remaining_quantity, reason, operator_id)
        VALUES (?, ?, 'out', -?, ?, ?, ?)
      `).run(productId, batchId, quantity, newQuantity, reason || '出库', operatorId || 1)

      if (newQuantity === 0) {
        db.prepare('DELETE FROM inventory WHERE id = ?').run(inventory.id)
      }
    })

    transaction()

    return { 
      success: true, 
      message: '出库成功'
    }
  } catch (error) {
    return { success: false, message: '出库操作失败' }
  }
})
