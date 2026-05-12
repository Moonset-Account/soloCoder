import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import prisma from '$lib/server/prisma';

export const GET: RequestHandler = async ({ url }) => {
  try {
    const status = url.searchParams.get('status');
    const clientId = url.searchParams.get('clientId');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');

    const where: any = {};
    if (status && status !== 'all') where.status = status;
    if (clientId && clientId !== 'all') where.clientId = clientId;
    if (startDate) where.issueDate = { ...where.issueDate, gte: new Date(startDate) };
    if (endDate) where.issueDate = { ...where.issueDate, lte: new Date(endDate) };

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        client: true,
        project: true,
        transactions: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return json(invoices);
  } catch (e) {
    console.error('获取账单列表失败:', e);
    return error(500, '获取账单列表失败');
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const data = await request.json();
    
    const lastInvoice = await prisma.invoice.findFirst({
      orderBy: { createdAt: 'desc' }
    });
    
    const nextNumber = lastInvoice 
      ? parseInt(lastInvoice.invoiceNumber.replace('INV', '')) + 1 
      : parseInt(new Date().toISOString().slice(0, 7).replace('-', '')) * 1000 + 1;
    
    const invoiceNumber = `INV${nextNumber}`;

    const invoice = await prisma.invoice.create({
      data: {
        ...data,
        invoiceNumber,
        amount: parseFloat(data.amount),
        discountAmount: data.discountAmount ? parseFloat(data.discountAmount) : 0
      },
      include: {
        client: true,
        project: true
      }
    });

    return json(invoice, { status: 201 });
  } catch (e) {
    console.error('创建账单失败:', e);
    return error(500, '创建账单失败');
  }
};
