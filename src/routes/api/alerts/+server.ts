import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import prisma from '$lib/server/prisma';

export const GET: RequestHandler = async ({ url }) => {
  try {
    const unresolved = url.searchParams.get('unresolved') === 'true';
    const alerts = await prisma.alert.findMany({
      where: unresolved ? { isResolved: false } : undefined,
      include: {
        invoice: true
      },
      orderBy: { createdAt: 'desc' }
    });
    return json(alerts);
  } catch (e) {
    console.error('获取提醒列表失败:', e);
    return error(500, '获取提醒列表失败');
  }
};

export const PATCH: RequestHandler = async ({ request }) => {
  try {
    const { id, isResolved } = await request.json();
    const alert = await prisma.alert.update({
      where: { id },
      data: { isResolved, resolvedAt: isResolved ? new Date() : null }
    });
    return json(alert);
  } catch (e) {
    console.error('更新提醒失败:', e);
    return error(500, '更新提醒失败');
  }
};
