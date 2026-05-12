import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json, query }) => {
  initDb();
  const db = getDb();
  
  const status = query.get('status');
  const locationId = query.get('locationId');
  const teaTypeId = query.get('teaTypeId');
  
  let sql = `
    SELECT 
      b.*,
      tt.name as tea_type_name,
      tt.category as tea_category,
      tt.ideal_min_humidity,
      tt.ideal_max_humidity,
      sl.name as location_name,
      sl.zone as location_zone,
      sl.current_humidity
    FROM batches b
    JOIN tea_types tt ON b.tea_type_id = tt.id
    JOIN storage_locations sl ON b.location_id = sl.id
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (status) {
    sql += ' AND b.status = ?';
    params.push(status);
  }
  
  if (locationId) {
    sql += ' AND b.location_id = ?';
    params.push(parseInt(locationId));
  }
  
  if (teaTypeId) {
    sql += ' AND b.tea_type_id = ?';
    params.push(parseInt(teaTypeId));
  }
  
  sql += ' ORDER BY b.created_at DESC';
  
  const batches = db.prepare(sql).all(...params);
  
  json(200, { success: true, data: batches });
};

export const onPost: RequestHandler = async ({ json, request }) => {
  initDb();
  const db = getDb();
  
  try {
    const body = await request.json();
    
    const { batchNumber, teaTypeId, locationId, quantity, productionDate, expiryDate, notes } = body;
    
    if (!batchNumber || !teaTypeId || !locationId || !quantity || !productionDate || !expiryDate) {
      json(400, { success: false, error: '缺少必填字段' });
      return;
    }
    
    const result = db.prepare(`
      INSERT INTO batches (batch_number, tea_type_id, location_id, quantity, production_date, expiry_date, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, 'normal', ?)
    `).run(batchNumber, teaTypeId, locationId, quantity, productionDate, expiryDate, notes || '');
    
    db.prepare(`
      INSERT INTO inventory_changes (batch_id, change_type, quantity_change, previous_quantity, new_quantity, reason, performed_by, notes)
      VALUES (?, '入库', ?, 0, ?, '新茶入库', '系统', ?)
    `).run(result.lastInsertRowid, quantity, quantity, notes || '');
    
    json(200, { success: true, data: { id: result.lastInsertRowid } });
  } catch (error: any) {
    json(500, { success: false, error: error.message });
  }
};
