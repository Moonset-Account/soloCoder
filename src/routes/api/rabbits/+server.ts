import type { RequestHandler } from './$types';
import prisma from '$lib/prisma';
import { json } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url }) => {
  try {
    const group = url.searchParams.get('group');
    const status = url.searchParams.get('status');
    
    const where: any = {};
    if (group) where.group = group;
    if (status) where.status = status;

    const rabbits = await prisma.rabbit.findMany({
      where,
      include: {
        _count: {
          select: { weightRecords: true }
        }
      },
      orderBy: { tagNumber: 'asc' }
    });

    return json({ success: true, data: rabbits });
  } catch (error) {
    return json({ success: false, error: '获取兔子列表失败' }, { status: 500 });
  }
};
