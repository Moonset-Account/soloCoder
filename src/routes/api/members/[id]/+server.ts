import { json, error } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hasPermission, getUserFromCookie, isAdmin } from '$lib/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const member = await prisma.member.findUnique({
      where: { id: params.id },
      include: {
        measurements: {
          orderBy: { measuredAt: 'desc' },
          include: { user: true }
        },
        sessions: {
          orderBy: { scheduledAt: 'desc' },
          include: { user: true }
        },
        alerts: {
          orderBy: { triggeredAt: 'desc' }
        }
      }
    });

    if (!member) {
      throw error(404, '会员不存在');
    }

    return json(member);
  } catch (e: any) {
    console.error('Get member error:', e);
    throw error(e.status || 500, e.message || '获取会员信息失败');
  }
};

export const PUT: RequestHandler = async ({ params, request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const body = await request.json();
    const { name, gender, birthDate, phone, email, notes, totalSessions, usedSessions } = body;

    const member = await prisma.member.update({
      where: { id: params.id },
      data: {
        name: name || undefined,
        gender: gender !== undefined ? gender : undefined,
        birthDate: birthDate ? new Date(birthDate) : undefined,
        phone: phone !== undefined ? phone : undefined,
        email: email !== undefined ? email : undefined,
        notes: notes !== undefined ? notes : undefined,
        totalSessions: totalSessions !== undefined ? totalSessions : undefined,
        usedSessions: usedSessions !== undefined ? usedSessions : undefined
      }
    });

    return json(member);
  } catch (e: any) {
    console.error('Update member error:', e);
    throw error(e.status || 500, e.message || '更新会员失败');
  }
};

export const DELETE: RequestHandler = async ({ params, request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!user || !isAdmin(user.role)) {
      throw error(403, '仅管理员可删除会员');
    }

    await prisma.member.delete({
      where: { id: params.id }
    });

    return json({ success: true });
  } catch (e: any) {
    console.error('Delete member error:', e);
    throw error(e.status || 500, e.message || '删除会员失败');
  }
};
