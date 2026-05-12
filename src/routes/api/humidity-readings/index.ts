import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json, query }) => {
  initDb();
  const db = getDb();
  
  const locationId = query.get('locationId');
  const days = query.get('days') ? parseInt(query.get('days')!) : 7;
  
  let sql = `
    SELECT *
    FROM humidity_readings
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (locationId) {
    sql += ' AND location_id = ?';
    params.push(parseInt(locationId));
  }
  
  sql += " AND julianday('now') - julianday(reading_time) <= ?";
  params.push(days);
  
  sql += ' ORDER BY reading_time ASC';
  
  const readings = db.prepare(sql).all(...params);
  
  json(200, { success: true, data: readings });
};
