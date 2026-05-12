import prisma from '$lib/prisma';
import * as crypto from 'crypto';
import type { UserRole } from '$lib/types';

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    return null;
  }

  const hashedPassword = hashPassword(password);
  if (user.password !== hashedPassword) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id }
  });

  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

export function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
  const roleHierarchy: Record<UserRole, number> = {
    STAFF: 1,
    WAREHOUSE: 2,
    ADMIN: 3
  };

  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
}
