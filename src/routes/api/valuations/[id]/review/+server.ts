import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const POST: RequestHandler = async ({ params, request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  if (locals.user.role !== 'ADMIN' && locals.user.role !== 'REVIEWER') {
    return json({ success: false, error: '无权限审核' }, { status: 403 });
  }

  try {
    const { id } = params;
    const body = await request.json();
    const { action, comment } = body;

    if (!action || (action !== 'APPROVE' && action !== 'REJECT')) {
      return json({ success: false, error: '请提供有效操作' }, { status: 400 });
    }

    const valuation = await prisma.valuation.findUnique({ where: { id } });
    if (!valuation) {
      return json({ success: false, error: '估价不存在' }, { status: 404 });
    }

    if (valuation.status !== 'PENDING_REVIEW') {
      return json({ success: false, error: '该估价不在待审核状态' }, { status: 400 });
    }

    const updated = await prisma.valuation.update({
      where: { id },
      data: {
        status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        reviewedById: locals.user.id,
        reviewComment: comment || null
      }
    });

    if (action === 'APPROVE') {
      await prisma.vehicle.update({
        where: { id: valuation.vehicleId },
        data: {
          status: 'VALUATION_APPROVED',
          estimatedPrice: valuation.proposedPrice
        }
      });
    }

    await prisma.auditLog.create({
      data: {
        vehicleId: valuation.vehicleId,
        userId: locals.user.id,
        action: action === 'APPROVE' ? 'APPROVE' : 'REJECT',
        entityType: 'Valuation',
        entityId: valuation.id,
        description: action === 'APPROVE' 
          ? `审核通过估价，报价：¥${valuation.proposedPrice.toLocaleString()}`
          : `拒绝估价：${comment || '无理由'}`
      }
    });

    return json({ success: true, data: updated });
  } catch (error) {
    console.error('Review valuation error:', error);
    return json({ success: false, error: '审核估价失败' }, { status: 500 });
  }
};
