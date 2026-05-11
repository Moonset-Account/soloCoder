import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      vehicleId,
      roundNumber,
      sellerAskingPrice,
      ourOfferPrice,
      counterPrice,
      negotiationResult,
      notes,
      contactName,
      contactPhone
    } = body;

    if (!vehicleId || sellerAskingPrice === undefined || ourOfferPrice === undefined) {
      return json({ success: false, error: '请填写必填字段' }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return json({ success: false, error: '车辆不存在' }, { status: 404 });
    }

    const existingNegotiations = await prisma.negotiation.count({ where: { vehicleId } });
    const actualRound = roundNumber || existingNegotiations + 1;

    const negotiation = await prisma.negotiation.create({
      data: {
        vehicleId,
        createdById: locals.user.id,
        roundNumber: actualRound,
        sellerAskingPrice,
        ourOfferPrice,
        counterPrice: counterPrice || null,
        negotiationResult: negotiationResult || null,
        notes: notes || null,
        contactName: contactName || null,
        contactPhone: contactPhone || null
      }
    });

    if (vehicle.status === 'VALUATION_APPROVED') {
      await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { status: 'NEGOTIATION_IN_PROGRESS' }
      });
    }

    if (negotiationResult === 'AGREED') {
      await prisma.vehicle.update({
        where: { id: vehicleId },
        data: {
          status: 'NEGOTIATION_COMPLETED',
          purchasePrice: counterPrice || ourOfferPrice
        }
      });
    }

    await prisma.auditLog.create({
      data: {
        vehicleId,
        userId: locals.user.id,
        action: 'NEGOTIATE',
        entityType: 'Negotiation',
        entityId: negotiation.id,
        description: `第${actualRound}轮议价：卖方¥${sellerAskingPrice.toLocaleString()}，我方¥${ourOfferPrice.toLocaleString()}`
      }
    });

    return json({ success: true, data: negotiation });
  } catch (error) {
    console.error('Create negotiation error:', error);
    return json({ success: false, error: '创建议价记录失败' }, { status: 500 });
  }
};
