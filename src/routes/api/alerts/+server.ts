import type { RequestHandler } from './$types';
import prisma from '$lib/prisma';
import { json } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url }) => {
  try {
    const status = url.searchParams.get('status');
    const level = url.searchParams.get('level');
    const rabbitId = url.searchParams.get('rabbitId');
    
    const where: any = {};
    if (status) where.status = status;
    if (level) where.level = level;
    if (rabbitId) where.rabbitId = rabbitId;

    const alerts = await prisma.alert.findMany({
      where,
      include: { rabbit: true },
      orderBy: { createdAt: 'desc' },
      take: 200
    });

    return json({ success: true, data: alerts });
  } catch (error) {
    return json({ success: false, error: '获取告警列表失败' }, { status: 500 });
  }
};
