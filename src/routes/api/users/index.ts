import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json }) => {
  initDb();
  const db = getDb();
  
  const users = db.prepare('SELECT id, username, role, name FROM users ORDER BY name').all();
  
  json(200, { success: true, data: users });
};
