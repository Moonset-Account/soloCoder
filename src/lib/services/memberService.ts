import { getDB } from '../db';
import type { Member, Verification, VerificationWithDetails } from '../types';

export function getAllMembers(): Member[] {
  const db = getDB();
  return db.prepare('SELECT * FROM members ORDER BY created_at DESC').all() as Member[];
}

export function getMemberById(id: number): Member | null {
  const db = getDB();
  return db.prepare('SELECT * FROM members WHERE id = ?').get(id) as Member | null;
}

export function getMemberByLicensePlate(licensePlate: string): Member | null {
  const db = getDB();
  return db.prepare('SELECT * FROM members WHERE license_plate = ?').get(licensePlate) as Member | null;
}

export function createMember(data: {
  name: string;
  phone: string;
  license_plate: string;
  card_type: string;
  total_uses: number;
  expire_date?: string;
}): { success: boolean; member?: Member; error?: string } {
  const db = getDB();
  
  try {
    const existing = db.prepare('SELECT * FROM members WHERE license_plate = ?').get(data.license_plate);
    
    if (existing) {
      return { success: false, error: '该车牌已绑定会员卡' };
    }
    
    const stmt = db.prepare(`
      INSERT INTO members (name, phone, license_plate, card_type, total_uses, remaining_uses, expire_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      data.name,
      data.phone,
      data.license_plate,
      data.card_type,
      data.total_uses,
      data.total_uses,
      data.expire_date || null
    );
    
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(result.lastInsertRowid) as Member;
    
    return { success: true, member };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function updateMember(id: number, data: Partial<Member>): { success: boolean; member?: Member; error?: string } {
  const db = getDB();
  
  try {
    const updates: string[] = [];
    const values: any[] = [];
    
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        updates.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (updates.length === 0) {
      return { success: false, error: '没有更新内容' };
    }
    
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    db.prepare(`UPDATE members SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(id) as Member;
    return { success: true, member };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function getVerifications(filters?: {
  status?: string;
  startDate?: string;
  endDate?: string;
  memberId?: number;
}): VerificationWithDetails[] {
  const db = getDB();
  
  let query = `
    SELECT v.*,
           m.name as member_name,
           m.phone as member_phone
    FROM verifications v
    LEFT JOIN members m ON v.member_id = m.id
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (filters?.status) {
    query += ' AND v.status = ?';
    params.push(filters.status);
  }
  
  if (filters?.startDate) {
    query += ' AND DATE(v.verified_at) >= DATE(?)';
    params.push(filters.startDate);
  }
  
  if (filters?.endDate) {
    query += ' AND DATE(v.verified_at) <= DATE(?)';
    params.push(filters.endDate);
  }
  
  if (filters?.memberId) {
    query += ' AND v.member_id = ?';
    params.push(filters.memberId);
  }
  
  query += ' ORDER BY v.verified_at DESC LIMIT 100';
  
  return db.prepare(query).all(...params) as VerificationWithDetails[];
}

export function getVerificationById(id: number): VerificationWithDetails | null {
  const db = getDB();
  
  const query = `
    SELECT v.*,
           m.name as member_name,
           m.phone as member_phone
    FROM verifications v
    LEFT JOIN members m ON v.member_id = m.id
    WHERE v.id = ?
  `;
  
  return db.prepare(query).get(id) as VerificationWithDetails | null;
}

export function refundVerification(id: number, notes?: string): { success: boolean; verification?: Verification; error?: string } {
  const db = getDB();
  
  try {
    const verification = db.prepare('SELECT * FROM verifications WHERE id = ?').get(id) as Verification | undefined;
    
    if (!verification) {
      return { success: false, error: '核销记录不存在' };
    }
    
    if (verification.status === 'refunded') {
      return { success: false, error: '该记录已退款' };
    }
    
    db.prepare(`
      UPDATE verifications SET 
        status = 'refunded',
        notes = COALESCE(?, notes)
      WHERE id = ?
    `).run(notes || null, id);
    
    db.prepare(`
      UPDATE members SET remaining_uses = remaining_uses + 1
      WHERE id = ?
    `).run(verification.member_id);
    
    const updated = db.prepare('SELECT * FROM verifications WHERE id = ?').get(id) as Verification;
    
    return { success: true, verification: updated };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
