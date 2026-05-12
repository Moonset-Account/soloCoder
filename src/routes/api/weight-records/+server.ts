import type { RequestHandler } from './$types';
import prisma from '$lib/prisma';
import { json } from '@sveltejs/kit';
import { WeightStatus } from '@prisma/client';

export const GET: RequestHandler = async ({ url }) => {
  try {
    const rabbitId = url.searchParams.get('rabbitId');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const status = url.searchParams.get('status');
    
    const where: any = {};
    if (rabbitId) where.rabbitId = rabbitId;
    if (startDate) where.recordedAt = { ...where.recordedAt, gte: new Date(startDate) };
    if (endDate) where.recordedAt = { ...where.recordedAt, lte: new Date(endDate) };
    if (status) where.status = status;

    const records = await prisma.weightRecord.findMany({
      where,
      include: { rabbit: true },
      orderBy: { recordedAt: 'desc' },
      take: 500
    });

    return json({ success: true, data: records });
  } catch (error) {
    return json({ success: false, error: '获取称重记录失败' }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request, locals }) => {
  try {
    const body = await request.json();
    const { rabbitId, weight, unit = 'g', notes, anomalies } = body;

    if (!rabbitId || !weight) {
      return json({ success: false, error: '缺少必填字段' }, { status: 400 });
    }

    const rabbit = await prisma.rabbit.findUnique({ where: { id: rabbitId } });
    if (!rabbit) {
      return json({ success: false, error: '兔子不存在' }, { status: 404 });
    }

    const numWeight = parseFloat(weight);
    let status = WeightStatus.NORMAL;
    let anomalyList = anomalies || '';

    if (numWeight < rabbit.expectedMinWeight) {
      status = numWeight < rabbit.expectedMinWeight - 200 ? WeightStatus.ABNORMAL : WeightStatus.WARNING;
      anomalyList = anomalyList ? anomalyList + '; 体重低于预期' : '体重低于预期';
    } else if (numWeight > rabbit.expectedMaxWeight) {
      status = numWeight > rabbit.expectedMaxWeight + 200 ? WeightStatus.ABNORMAL : WeightStatus.WARNING;
      anomalyList = anomalyList ? anomalyList + '; 体重高于预期' : '体重高于预期';
    }

    const record = await prisma.weightRecord.create({
      data: {
        rabbitId,
        weight: numWeight,
        unit,
        convertedWeight: Math.round(numWeight / 10),
        convertedUnit: 'kg',
        recordedAt: new Date(),
        recordedBy: locals.user?.name || '未知',
        status,
        notes,
        anomalies: anomalyList || null
      },
      include: { rabbit: true }
    });

    if (status !== WeightStatus.NORMAL) {
      await prisma.alert.create({
        data: {
          rabbitId,
          type: 'WEIGHT_ANOMALY',
          level: status === WeightStatus.ABNORMAL ? 'CRITICAL' : 'WARNING',
          message: `${rabbit.tagNumber} 体重异常: ${numWeight}g`,
          weightRecordId: record.id
        }
      });
    }

    return json({ success: true, data: record });
  } catch (error) {
    return json({ success: false, error: '创建称重记录失败' }, { status: 500 });
  }
};
