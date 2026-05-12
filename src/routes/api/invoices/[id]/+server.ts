import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import prisma from '$lib/server/prisma';

export const GET: RequestHandler = async ({ params }) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: params.id },
      include: {
        client: true,
        project: true,
        transactions: true
      }
    });

    if (!invoice) {
      return error(404, '账单不存在');
    }

    return json(invoice);
  } catch (e) {
    console.error('获取账单详情失败:', e);
    return error(500, '获取账单详情失败');
  }
};

export const PATCH: RequestHandler = async ({ params, request }) => {
  try {
    const data = await request.json();
    
    if (data.amount) data.amount = parseFloat(data.amount);
    if (data.paidAmount) data.paidAmount = parseFloat(data.paidAmount);
    if (data.discountAmount) data.discountAmount = parseFloat(data.discountAmount);

    const invoice = await prisma.invoice.update({
      where: { id: params.id },
      data,
      include: {
        client: true,
        project: true
      }
    });

    return json(invoice);
  } catch (e) {
    console.error('更新账单失败:', e);
    return error(500, '更新账单失败');
  }
};
