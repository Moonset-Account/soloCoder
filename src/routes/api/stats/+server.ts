import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import prisma from '$lib/server/prisma';

export const GET: RequestHandler = async () => {
  try {
    const [invoices, projects, alerts, transactions] = await Promise.all([
      prisma.invoice.findMany({ include: { transactions: true } }),
      prisma.project.findMany({ include: { costItems: true } }),
      prisma.alert.findMany({ where: { isResolved: false } }),
      prisma.transaction.findMany()
    ]);

    const totalReceivable = invoices.reduce((sum, inv) => 
      sum + parseFloat(inv.amount.toString()) - parseFloat(inv.discountAmount.toString()), 0);
    const totalReceived = invoices.reduce((sum, inv) => 
      sum + parseFloat(inv.paidAmount.toString()), 0);
    const pendingAmount = totalReceivable - totalReceived;

    const monthlyStats = [];
    for (let i = 0; i < 6; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      const monthInvoices = invoices.filter(inv => {
        const invDate = new Date(inv.issueDate);
        return invDate >= monthStart && invDate <= monthEnd;
      });

      monthlyStats.push({
        month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        receivable: monthInvoices.reduce((sum, inv) => 
          sum + parseFloat(inv.amount.toString()) - parseFloat(inv.discountAmount.toString()), 0),
        received: monthInvoices.reduce((sum, inv) => 
          sum + parseFloat(inv.paidAmount.toString()), 0)
      });
    }

    const totalCost = projects.reduce((sum, proj) => 
      sum + proj.costItems.reduce((s, cost) => 
        s + parseFloat(cost.amount.toString()) * cost.quantity, 0), 0);
    const totalRevenue = totalReceived;
    const grossProfit = totalRevenue - totalCost;

    const projectStats = {
      total: projects.length,
      inProgress: projects.filter(p => p.status === 'in_progress').length,
      review: projects.filter(p => p.status === 'review').length,
      completed: projects.filter(p => p.status === 'completed').length
    };

    const clientStats = await prisma.client.findMany({
      include: {
        _count: { select: { projects: true, invoices: true } },
        invoices: true
      },
      take: 10
    });

    return json({
      financial: {
        totalReceivable,
        totalReceived,
        pendingAmount,
        totalCost,
        totalRevenue,
        grossProfit,
        collectionRate: totalReceivable > 0 ? (totalReceived / totalReceivable * 100).toFixed(1) : 0
      },
      monthly: monthlyStats.reverse(),
      projects: projectStats,
      alerts: {
        count: alerts.length,
        items: alerts
      },
      topClients: clientStats
    });
  } catch (e) {
    console.error('获取统计数据失败:', e);
    return error(500, '获取统计数据失败');
  }
};
