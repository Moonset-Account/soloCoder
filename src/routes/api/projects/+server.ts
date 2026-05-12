import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import prisma from '$lib/server/prisma';

export const GET: RequestHandler = async () => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        client: true,
        costItems: true,
        versions: true,
        invoices: true
      },
      orderBy: { createdAt: 'desc' }
    });
    return json(projects);
  } catch (e) {
    console.error('获取项目列表失败:', e);
    return error(500, '获取项目列表失败');
  }
};
