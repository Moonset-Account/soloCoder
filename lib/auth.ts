import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma';
import { UserRole } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = '7d';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(userId: string, role: UserRole): string {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): {
  userId: string;
  role: UserRole;
} | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string; role: UserRole };
  } catch {
    return null;
  }
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email, isActive: true },
  });

  if (!user) {
    return null;
  }

  const passwordMatch = await comparePassword(password, user.passwordHash);
  if (!passwordMatch) {
    return null;
  }

  const token = generateToken(user.id, user.role);
  return { user, token };
}

export const PERMISSIONS = {
  CREATE_WORK_ORDER: [
    UserRole.STUDENT,
    UserRole.DORM_MANAGER,
    UserRole.TEAM_LEADER,
  ],
  VIEW_ALL_WORK_ORDERS: [
    UserRole.DORM_MANAGER,
    UserRole.TEAM_LEADER,
    UserRole.WAREHOUSE_MANAGER,
  ],
  ASSIGN_WORK_ORDER: [UserRole.DORM_MANAGER, UserRole.TEAM_LEADER],
  CLAIM_WORK_ORDER: [UserRole.MAINTENANCE_WORKER],
  UPDATE_WORK_ORDER_STATUS: [
    UserRole.MAINTENANCE_WORKER,
    UserRole.TEAM_LEADER,
  ],
  REQUEST_PARTS: [UserRole.MAINTENANCE_WORKER, UserRole.TEAM_LEADER],
  APPROVE_PARTS: [UserRole.WAREHOUSE_MANAGER],
  MANAGE_INVENTORY: [UserRole.WAREHOUSE_MANAGER],
  ESCALATE_SLA: [UserRole.TEAM_LEADER],
  VIEW_AUDIT_LOGS: [UserRole.TEAM_LEADER],
};

export function hasPermission(role: UserRole, permission: keyof typeof PERMISSIONS): boolean {
  return PERMISSIONS[permission].includes(role);
}
