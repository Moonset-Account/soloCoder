import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json, query }) => {
  initDb();
  const db = getDb();
  
  const acknowledged = query.get('acknowledged');
  const severity = query.get('severity');
  
  let sql = `
    SELECT 
      a.*,
      b.batch_number,
      tt.name as tea_type_name,
      sl.name as location_name
    FROM alerts a
    JOIN batches b ON a.batch_id = b.id
    JOIN tea_types tt ON b.tea_type_id = tt.id
    JOIN storage_locations sl ON a.location_id = sl.id
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (acknowledged !== null) {
    sql += ' AND a.acknowledged = ?';
    params.push(acknowledged === 'true' ? 1 : 0);
  }
  
  if (severity) {
    sql += ' AND a.severity = ?';
    params.push(severity);
  }
  
  sql += ' ORDER BY a.created_at DESC';
  
  const alerts = db.prepare(sql).all(...params);
  
  json(200, { success: true, data: alerts });
};

export const onPost: RequestHandler = async ({ json, request }) => {
  initDb();
  const db = getDb();
  
  try {
    const body = await request.json();
    const { batchId, locationId, alertType, severity, message, humidityValue, threshold } = body;
    
    const result = db.prepare(`
      INSERT INTO alerts (batch_id, location_id, alert_type, severity, message, humidity_value, threshold)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(batchId, locationId, alertType, severity, message, humidityValue, threshold);
    
    json(200, { success: true, data: { id: result.lastInsertRowid } });
  } catch (error: any) {
    json(500, { success: false, error: error.message });
  }
};
