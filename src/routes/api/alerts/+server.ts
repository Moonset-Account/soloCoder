import { json, error } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hasPermission, getUserFromCookie } from '$lib/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const memberId = url.searchParams.get('memberId');
    const status = url.searchParams.get('status');
    const level = url.searchParams.get('level');

    const where: any = {};
    if (memberId) where.memberId = memberId;
    if (status) where.status = status;
    if (level) where.level = level;

    const alerts = await prisma.alert.findMany({
      where,
      include: {
        member: {
          select: { id: true, name: true }
        }
      },
      orderBy: { triggeredAt: 'desc' }
    });

    return json(alerts);
  } catch (e: any) {
    console.error('Get alerts error:', e);
    throw error(e.status || 500, e.message || '获取告警列表失败');
  }
};
