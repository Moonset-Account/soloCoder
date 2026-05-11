import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const [
      totalVehicles,
      pendingInspection,
      pendingReview,
      inNegotiation,
      inPreparation,
      sold,
      abnormalCount,
      purchasedVehicles
    ] = await Promise.all([
      prisma.vehicle.count(),
      prisma.vehicle.count({ where: { status: 'PENDING_INSPECTION' } }),
      prisma.vehicle.count({ where: { status: 'VALUATION_PENDING_REVIEW' } }),
      prisma.vehicle.count({ where: { status: 'NEGOTIATION_IN_PROGRESS' } }),
      prisma.vehicle.count({ where: { status: 'PREPARATION_IN_PROGRESS' } }),
      prisma.vehicle.count({ where: { status: 'SOLD' } }),
      prisma.vehicle.count({ where: { isAbnormal: true } }),
      prisma.vehicle.findMany({
        where: {
          OR: [{ status: 'PURCHASED' }, { status: 'PREPARATION_IN_PROGRESS' }, { status: 'PREPARATION_COMPLETED' }, { status: 'FOR_SALE' }, { status: 'SOLD' }]
        },
        select: {
          id: true,
          purchasePrice: true,
          finalPrice: true,
          status: true,
          repairs: {
            select: { actualCost: true, estimatedCost: true, status: true }
          },
          expenses: {
            select: { amount: true }
          }
        }
      })
    ]);

    let totalPurchaseAmount = 0;
    let totalSaleAmount = 0;
    let totalRepairCosts = 0;
    let totalOtherCosts = 0;

    for (const v of purchasedVehicles) {
      if (v.purchasePrice) {
        totalPurchaseAmount += Number(v.purchasePrice);
      }
      if (v.status === 'SOLD' && v.finalPrice) {
        totalSaleAmount += Number(v.finalPrice);
      }
      for (const r of v.repairs) {
        totalRepairCosts += Number(r.actualCost || r.estimatedCost || 0);
      }
      for (const e of v.expenses) {
        totalOtherCosts += Number(e.amount);
      }
    }

    const totalCost = totalPurchaseAmount + totalRepairCosts + totalOtherCosts;
    const totalProfit = totalSaleAmount > 0 ? totalSaleAmount - totalCost : 0;

    return json({
      success: true,
      data: {
        totalVehicles,
        pendingInspection,
        pendingReview,
        inNegotiation,
        inPreparation,
        sold,
        abnormalCount,
        totalPurchaseAmount,
        totalRepairCosts,
        totalOtherCosts,
        totalCost,
        totalSaleAmount,
        totalProfit
      }
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    return json({ success: false, error: '获取统计数据失败' }, { status: 500 });
  }
};
