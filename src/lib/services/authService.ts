import { getDB } from '../db';
import type { User } from '../types';

export function login(username: string, password: string): { success: boolean; user?: User; error?: string } {
  const db = getDB();
  
  const user = db.prepare(
    'SELECT id, username, name, role, created_at FROM users WHERE username = ? AND password = ?'
  ).get(username, password) as User | undefined;
  
  if (!user) {
    return { success: false, error: '用户名或密码错误' };
  }
  
  return { success: true, user };
}

export function getUserById(id: number): User | null {
  const db = getDB();
  return db.prepare(
    'SELECT id, username, name, role, created_at FROM users WHERE id = ?'
  ).get(id) as User | null;
}

export function getAllUsers(): User[] {
  const db = getDB();
  return db.prepare(
    'SELECT id, username, name, role, created_at FROM users ORDER BY id'
  ).all() as User[];
}

export function getWorkers(): User[] {
  const db = getDB();
  return db.prepare(
    "SELECT id, username, name, role, created_at FROM users WHERE role = 'worker' ORDER BY name"
  ).all() as User[];
}
