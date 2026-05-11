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
      basePrice,
      inspectionDeduction,
      marketAdjustment,
      additionalNotes,
      proposedPrice,
      factors,
      submitForReview
    } = body;

    if (!vehicleId || basePrice === undefined || proposedPrice === undefined) {
      return json({ success: false, error: '请填写必填字段' }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return json({ success: false, error: '车辆不存在' }, { status: 404 });
    }

    await prisma.valuation.updateMany({
      where: { vehicleId, isLatest: true },
      data: { isLatest: false, status: 'SUPERSEDED' }
    });

    const existingLatest = await prisma.valuation.findFirst({
      where: { vehicleId, isLatest: true }
    });
    const version = (existingLatest?.version || 0) + 1;

    const valuation = await prisma.valuation.create({
      data: {
        vehicleId,
        createdById: locals.user.id,
        basePrice,
        inspectionDeduction: inspectionDeduction || 0,
        marketAdjustment: marketAdjustment || 0,
        additionalNotes: additionalNotes || null,
        proposedPrice,
        status: submitForReview ? 'PENDING_REVIEW' : 'PENDING',
        version,
        isLatest: true,
        factors: factors && factors.length > 0 ? {
          create: factors.map((f: { factorType: string; factorName: string; description: string; impact: number; impactType: string }) => ({
            factorType: f.factorType,
            factorName: f.factorName,
            description: f.description,
            impact: f.impact,
            impactType: f.impactType || 'DEDUCTION'
          }))
        } : undefined
      },
      include: { factors: true }
    });

    if (submitForReview) {
      await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { status: 'VALUATION_PENDING_REVIEW' }
      });
    }

    await prisma.auditLog.create({
      data: {
        vehicleId,
        userId: locals.user.id,
        action: submitForReview ? 'REVIEW' : 'CREATE',
        entityType: 'Valuation',
        entityId: valuation.id,
        description: submitForReview 
          ? `提交估价审核，报价：¥${proposedPrice.toLocaleString()}`
          : `创建估价草稿，报价：¥${proposedPrice.toLocaleString()}`
      }
    });

    return json({ success: true, data: valuation });
  } catch (error) {
    console.error('Create valuation error:', error);
    return json({ success: false, error: '创建估价失败' }, { status: 500 });
  }
};
