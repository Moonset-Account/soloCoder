import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import prisma from '$lib/server/prisma';

export const POST: RequestHandler = async ({ params, request }) => {
  try {
    const { amount, paymentMethod, payer, note } = await request.json();

    const invoice = await prisma.invoice.findUnique({
      where: { id: params.id }
    });

    if (!invoice) {
      return error(404, '账单不存在');
    }

    const newPaidAmount = parseFloat(invoice.paidAmount.toString()) + parseFloat(amount);
    const totalDue = parseFloat(invoice.amount.toString()) - parseFloat(invoice.discountAmount.toString());
    const isFullyPaid = newPaidAmount >= totalDue;

    await prisma.$transaction([
      prisma.transaction.create({
        data: {
          invoiceId: params.id,
          type: 'income',
          amount: parseFloat(amount),
          paymentMethod,
          payer,
          note
        }
      }),
      prisma.invoice.update({
        where: { id: params.id },
        data: {
          paidAmount: newPaidAmount,
          status: isFullyPaid ? 'paid' : 'partial',
          paidDate: isFullyPaid ? new Date() : invoice.paidDate
        }
      })
    ]);

    const updatedInvoice = await prisma.invoice.findUnique({
      where: { id: params.id },
      include: {
        client: true,
        project: true,
        transactions: true
      }
    });

    return json(updatedInvoice);
  } catch (e) {
    console.error('登记收款失败:', e);
    return error(500, '登记收款失败');
  }
};
