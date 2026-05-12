import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import prisma from '$lib/server/prisma';

export const GET: RequestHandler = async () => {
  try {
    const clients = await prisma.client.findMany({
      include: {
        _count: { select: { projects: true, invoices: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    return json(clients);
  } catch (e) {
    console.error('获取客户列表失败:', e);
    return error(500, '获取客户列表失败');
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const data = await request.json();
    const client = await prisma.client.create({ data });
    return json(client, { status: 201 });
  } catch (e) {
    console.error('创建客户失败:', e);
    return error(500, '创建客户失败');
  }
};
