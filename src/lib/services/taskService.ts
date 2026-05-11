import { getDB } from '../db';
import type { Task, TaskWithDetails, TaskStatus, TaskLog, DailyStats } from '../types';

export function getTasksWithDetails(status?: TaskStatus): TaskWithDetails[] {
  const db = getDB();
  
  let query = `
    SELECT t.*, 
           m.name as member_name, 
           m.phone as member_phone,
           w.name as workstation_name,
           u.name as worker_name
    FROM tasks t
    LEFT JOIN members m ON t.member_id = m.id
    LEFT JOIN workstations w ON t.workstation_id = w.id
    LEFT JOIN users u ON t.assigned_worker_id = u.id
  `;
  
  const params: string[] = [];
  
  if (status) {
    query += ' WHERE t.status = ?';
    params.push(status);
  }
  
  query += ' ORDER BY t.priority DESC, t.queue_order ASC, t.created_at ASC';
  
  return db.prepare(query).all(...params) as TaskWithDetails[];
}

export function getTaskById(id: number): TaskWithDetails | null {
  const db = getDB();
  
  const query = `
    SELECT t.*, 
           m.name as member_name, 
           m.phone as member_phone,
           w.name as workstation_name,
           u.name as worker_name
    FROM tasks t
    LEFT JOIN members m ON t.member_id = m.id
    LEFT JOIN workstations w ON t.workstation_id = w.id
    LEFT JOIN users u ON t.assigned_worker_id = u.id
    WHERE t.id = ?
  `;
  
  return db.prepare(query).get(id) as TaskWithDetails | null;
}

export function createTask(data: {
  member_id: number;
  service_type: string;
  priority?: number;
  notes?: string;
  estimated_duration?: number;
}): { success: boolean; task?: Task; error?: string } {
  const db = getDB();
  
  try {
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(data.member_id) as any;
    
    if (!member) {
      return { success: false, error: '会员不存在' };
    }
    
    if (member.remaining_uses <= 0) {
      return { success: false, error: '会员余额不足' };
    }
    
    const maxQueueOrder = db.prepare(
      'SELECT MAX(queue_order) as max_order FROM tasks WHERE status = ?'
    ).get('queued') as { max_order: number | null };
    
    const nextQueueOrder = (maxQueueOrder.max_order || 0) + 1;
    
    const stmt = db.prepare(`
      INSERT INTO tasks (
        member_id, card_type, service_type, license_plate, 
        priority, queue_order, status, notes, estimated_duration
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      data.member_id,
      member.card_type,
      data.service_type,
      member.license_plate,
      data.priority || 0,
      nextQueueOrder,
      'queued',
      data.notes || null,
      data.estimated_duration || 30
    );
    
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid) as Task;
    
    return { success: true, task };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function updateTaskStatus(taskId: number, newStatus: TaskStatus, userId?: number, notes?: string): { success: boolean; task?: Task; error?: string } {
  const db = getDB();
  
  try {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task | undefined;
    
    if (!task) {
      return { success: false, error: '任务不存在' };
    }
    
    const oldStatus = task.status;
    
    const updateData: any = { status: newStatus };
    const now = new Date().toISOString();
    
    if (newStatus === 'in_progress' && oldStatus !== 'in_progress') {
      updateData.started_at = now;
    } else if (newStatus === 'completed' && oldStatus !== 'completed') {
      updateData.completed_at = now;
    } else if (newStatus === 'cancelled' && oldStatus !== 'cancelled') {
      updateData.cancelled_at = now;
    }
    
    const updateStmt = db.prepare(`
      UPDATE tasks SET 
        status = ?,
        started_at = COALESCE(?, started_at),
        completed_at = COALESCE(?, completed_at),
        cancelled_at = COALESCE(?, cancelled_at)
      WHERE id = ?
    `);
    
    updateStmt.run(
      newStatus,
      updateData.started_at || null,
      updateData.completed_at || null,
      updateData.cancelled_at || null,
      taskId
    );
    
    db.prepare(`
      INSERT INTO task_logs (task_id, from_status, to_status, user_id, notes)
      VALUES (?, ?, ?, ?, ?)
    `).run(taskId, oldStatus, newStatus, userId || null, notes || null);
    
    if (newStatus === 'completed') {
      db.prepare(`
        UPDATE members 
        SET remaining_uses = remaining_uses - 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(task.member_id);
      
      db.prepare(`
        INSERT INTO verifications (task_id, member_id, license_plate, card_type, service_type, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        taskId,
        task.member_id,
        task.license_plate,
        task.card_type,
        task.service_type,
        'success'
      );
    }
    
    if (newStatus === 'cancelled' && oldStatus === 'queued') {
      const cancelledOrder = task.queue_order;
      db.prepare(`
        UPDATE tasks SET queue_order = queue_order - 1 
        WHERE status = ? AND queue_order > ?
      `).run('queued', cancelledOrder);
    }
    
    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task;
    
    return { success: true, task: updatedTask };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function updateTaskPriority(taskId: number, priority: number): { success: boolean; task?: Task; error?: string } {
  const db = getDB();
  
  try {
    db.prepare('UPDATE tasks SET priority = ? WHERE id = ?').run(priority, taskId);
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task;
    return { success: true, task };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function reorderQueue(taskId: number, newOrder: number): { success: boolean; error?: string } {
  const db = getDB();
  
  try {
    const task = db.prepare('SELECT queue_order FROM tasks WHERE id = ? AND status = ?').get(taskId, 'queued') as { queue_order: number } | undefined;
    
    if (!task) {
      return { success: false, error: '任务不在队列中' };
    }
    
    const oldOrder = task.queue_order;
    
    if (oldOrder === newOrder) {
      return { success: true };
    }
    
    db.transaction(() => {
      if (newOrder > oldOrder) {
        db.prepare(`
          UPDATE tasks SET queue_order = queue_order - 1 
          WHERE status = ? AND queue_order > ? AND queue_order <= ?
        `).run('queued', oldOrder, newOrder);
      } else {
        db.prepare(`
          UPDATE tasks SET queue_order = queue_order + 1 
          WHERE status = ? AND queue_order >= ? AND queue_order < ?
        `).run('queued', newOrder, oldOrder);
      }
      
      db.prepare('UPDATE tasks SET queue_order = ? WHERE id = ?').run(newOrder, taskId);
    })();
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function assignWorkstation(taskId: number, workstationId: number, workerId: number): { success: boolean; error?: string } {
  const db = getDB();
  
  try {
    const workstation = db.prepare('SELECT * FROM workstations WHERE id = ?').get(workstationId) as any;
    
    if (!workstation || workstation.status === 'maintenance') {
      return { success: false, error: '工位不可用' };
    }
    
    db.prepare(`
      UPDATE tasks SET 
        workstation_id = ?,
        assigned_worker_id = ?
      WHERE id = ?
    `).run(workstationId, workerId, taskId);
    
    db.prepare(`
      UPDATE workstations SET 
        status = 'busy',
        current_task_id = ?
      WHERE id = ?
    `).run(taskId, workstationId);
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function getTaskLogs(taskId: number): TaskLog[] {
  const db = getDB();
  
  return db.prepare(`
    SELECT tl.*, u.name as user_name
    FROM task_logs tl
    LEFT JOIN users u ON tl.user_id = u.id
    WHERE tl.task_id = ?
    ORDER BY tl.created_at DESC
  `).all(taskId) as TaskLog[];
}

export function getDailyStats(): DailyStats {
  const db = getDB();
  
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
  
  const stats = db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
      SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
      SUM(CASE WHEN status = 'queued' THEN 1 ELSE 0 END) as queued,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
    FROM tasks
    WHERE DATE(created_at) = DATE(?)
  `).get(startOfDay) as any;
  
  const byCardType = db.prepare(`
    SELECT card_type, COUNT(*) as count
    FROM tasks
    WHERE DATE(created_at) = DATE(?)
    GROUP BY card_type
  `).all(startOfDay) as any[];
  
  const byServiceType = db.prepare(`
    SELECT service_type, COUNT(*) as count
    FROM tasks
    WHERE DATE(created_at) = DATE(?)
    GROUP BY service_type
  `).all(startOfDay) as any[];
  
  return {
    total: stats.total || 0,
    completed: stats.completed || 0,
    in_progress: stats.in_progress || 0,
    queued: stats.queued || 0,
    pending: stats.pending || 0,
    cancelled: stats.cancelled || 0,
    by_card_type: byCardType.reduce((acc, item) => {
      acc[item.card_type] = item.count;
      return acc;
    }, {} as Record<string, number>),
    by_service_type: byServiceType.reduce((acc, item) => {
      acc[item.service_type] = item.count;
      return acc;
    }, {} as Record<string, number>),
  };
}

export function bulkUpdateStatus(taskIds: number[], newStatus: TaskStatus, userId?: number): { success: boolean; updated: number; errors: string[] } {
  const errors: string[] = [];
  let updated = 0;
  
  for (const id of taskIds) {
    const result = updateTaskStatus(id, newStatus, userId);
    if (result.success) {
      updated++;
    } else {
      errors.push(`任务 ${id}: ${result.error}`);
    }
  }
  
  return { success: errors.length === 0, updated, errors };
}
