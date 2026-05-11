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

    const measurement = await prisma.measurement.findUnique({
      where: { id: params.id },
      include: {
        member: true,
        user: true
      }
    });

    if (!measurement) {
      throw error(404, '体测数据不存在');
    }

    return json(measurement);
  } catch (e: any) {
    console.error('Get measurement error:', e);
    throw error(e.status || 500, e.message || '获取体测数据失败');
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

    const measurement = await prisma.measurement.update({
      where: { id: params.id },
      data: {
        ...body,
        measuredAt: body.measuredAt ? new Date(body.measuredAt) : undefined
      }
    });

    return json(measurement);
  } catch (e: any) {
    console.error('Update measurement error:', e);
    throw error(e.status || 500, e.message || '更新体测数据失败');
  }
};

export const DELETE: RequestHandler = async ({ params, request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!user || !isAdmin(user.role)) {
      throw error(403, '仅管理员可删除体测数据');
    }

    await prisma.measurement.delete({
      where: { id: params.id }
    });

    return json({ success: true });
  } catch (e: any) {
    console.error('Delete measurement error:', e);
    throw error(e.status || 500, e.message || '删除体测数据失败');
  }
};
