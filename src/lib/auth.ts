import type { User } from '@prisma/client';
import prisma from '$lib/prisma';

export async function getUserFromCookie(cookie: string | null): Promise<User | null> {
  if (!cookie) return null;

  const match = cookie.match(/user_id=([^;]+)/);
  if (!match) return null;

  const userId = match[1];

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    return user;
  } catch {
    return null;
  }
}

export function isAdmin(role: string): boolean {
  return role === 'ADMIN';
}

export function hasPermission(user: User | null, requiredRole: 'ADMIN' | 'STAFF'): boolean {
  if (!user) return false;
  if (requiredRole === 'STAFF') return true;
  return isAdmin(user.role);
}
