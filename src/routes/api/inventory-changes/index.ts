import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json, query }) => {
  initDb();
  const db = getDb();
  
  const batchId = query.get('batchId');
  const changeType = query.get('changeType');
  const limit = query.get('limit') ? parseInt(query.get('limit')!) : 50;
  
  let sql = `
    SELECT 
      ic.*,
      b.batch_number,
      tt.name as tea_type_name
    FROM inventory_changes ic
    JOIN batches b ON ic.batch_id = b.id
    JOIN tea_types tt ON b.tea_type_id = tt.id
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (batchId) {
    sql += ' AND ic.batch_id = ?';
    params.push(parseInt(batchId));
  }
  
  if (changeType) {
    sql += ' AND ic.change_type = ?';
    params.push(changeType);
  }
  
  sql += ' ORDER BY ic.created_at DESC LIMIT ?';
  params.push(limit);
  
  const changes = db.prepare(sql).all(...params);
  
  json(200, { success: true, data: changes });
};

export const onPost: RequestHandler = async ({ json, request }) => {
  initDb();
  const db = getDb();
  
  try {
    const body = await request.json();
    const { batchId, changeType, quantityChange, reason, performedBy, notes } = body;
    
    const batch = db.prepare('SELECT quantity FROM batches WHERE id = ?').get(parseInt(batchId)) as { quantity: number };
    
    if (!batch) {
      json(404, { success: false, error: '批次不存在' });
      return;
    }
    
    const newQuantity = batch.quantity + quantityChange;
    
    db.prepare('UPDATE batches SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newQuantity, parseInt(batchId));
    
    const result = db.prepare(`
      INSERT INTO inventory_changes (batch_id, change_type, quantity_change, previous_quantity, new_quantity, reason, performed_by, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(batchId, changeType, quantityChange, batch.quantity, newQuantity, reason, performedBy || '系统', notes || '');
    
    json(200, { success: true, data: { id: result.lastInsertRowid, newQuantity } });
  } catch (error: any) {
    json(500, { success: false, error: error.message });
  }
};
