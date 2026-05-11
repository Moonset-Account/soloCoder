import { getDB } from '../db';
import type { Workstation } from '../types';

export function getAllWorkstations(): Workstation[] {
  const db = getDB();
  return db.prepare('SELECT * FROM workstations ORDER BY id').all() as Workstation[];
}

export function getWorkstationById(id: number): Workstation | null {
  const db = getDB();
  return db.prepare('SELECT * FROM workstations WHERE id = ?').get(id) as Workstation | null;
}

export function getAvailableWorkstations(): Workstation[] {
  const db = getDB();
  return db.prepare(
    "SELECT * FROM workstations WHERE status = 'idle' ORDER BY id"
  ).all() as Workstation[];
}

export function updateWorkstationStatus(
  id: number,
  status: Workstation['status']
): { success: boolean; workstation?: Workstation; error?: string } {
  const db = getDB();
  
  try {
    const workstation = db.prepare('SELECT * FROM workstations WHERE id = ?').get(id) as Workstation | undefined;
    
    if (!workstation) {
      return { success: false, error: '工位不存在' };
    }
    
    if (status === 'busy' && workstation.current_task_id) {
      return { success: false, error: '该工位正在使用中' };
    }
    
    db.prepare('UPDATE workstations SET status = ? WHERE id = ?').run(status, id);
    
    const updated = db.prepare('SELECT * FROM workstations WHERE id = ?').get(id) as Workstation;
    
    return { success: true, workstation: updated };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function releaseWorkstation(id: number): { success: boolean; error?: string } {
  const db = getDB();
  
  try {
    db.prepare(`
      UPDATE workstations SET 
        status = 'idle',
        current_task_id = NULL
      WHERE id = ?
    `).run(id);
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
