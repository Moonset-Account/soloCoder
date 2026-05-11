import { json, error } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hasPermission, getUserFromCookie } from '$lib/auth';
import { calculateBMI, calculateChange, getMetricLabel, type AlertLevel } from '$lib/utils';
import type { RequestHandler } from './$types';

function checkForAbnormalChanges(
  oldMeasurement: any,
  newData: any
): Array<{ metric: string; oldValue: number; newValue: number; changePct: number; level: AlertLevel }> {
  const anomalies: Array<{ metric: string; oldValue: number; newValue: number; changePct: number; level: AlertLevel }> = [];
  const metricsToCheck = [
    { key: 'weightKg', threshold: 5 },
    { key: 'bodyFatPct', threshold: 5 },
    { key: 'muscleMass', threshold: 5 }
  ];

  for (const { key, threshold } of metricsToCheck) {
    const oldVal = oldMeasurement[key];
    const newVal = newData[key];

    if (oldVal && newVal) {
      const { changePct } = calculateChange(oldVal, newVal);
      const absChange = Math.abs(changePct);
      if (absChange >= threshold) {
        anomalies.push({
          metric: key,
          oldValue: oldVal,
          newValue: newVal,
          changePct,
          level: absChange >= threshold * 2 ? 'DANGER' : 'WARNING'
        });
      }
    }
  }

  return anomalies;
}

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const memberId = url.searchParams.get('memberId');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');

    const where: any = {};
    if (memberId) where.memberId = memberId;
    if (startDate || endDate) {
      where.measuredAt = {};
      if (startDate) where.measuredAt.gte = new Date(startDate);
      if (endDate) where.measuredAt.lte = new Date(endDate);
    }

    const measurements = await prisma.measurement.findMany({
      where,
      include: {
        member: {
          select: { id: true, name: true }
        },
        user: {
          select: { id: true, name: true }
        }
      },
      orderBy: { measuredAt: 'desc' }
    });

    return json(measurements);
  } catch (e: any) {
    console.error('Get measurements error:', e);
    throw error(e.status || 500, e.message || '获取体测数据失败');
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    if (!user) {
      throw error(401, '未授权');
    }

    const body = await request.json();
    const {
      memberId, heightCm, weightKg, bodyFatPct, muscleMass, waterPct, bmr,
      waistCm, hipCm, chestCm, armCm, thighCm, notes, measuredAt
    } = body;

    if (!memberId || !heightCm || !weightKg) {
      throw error(400, '会员ID、身高、体重为必填项');
    }

    const bmi = calculateBMI(heightCm, weightKg);

    const lastMeasurement = await prisma.measurement.findFirst({
      where: { memberId },
      orderBy: { measuredAt: 'desc' }
    });

    const newMeasurement = await prisma.measurement.create({
      data: {
        memberId,
        userId: user.id,
        heightCm,
        weightKg,
        bodyFatPct: bodyFatPct || null,
        muscleMass: muscleMass || null,
        waterPct: waterPct || null,
        bmr: bmr || null,
        bmi,
        waistCm: waistCm || null,
        hipCm: hipCm || null,
        chestCm: chestCm || null,
        armCm: armCm || null,
        thighCm: thighCm || null,
        notes: notes || null,
        measuredAt: measuredAt ? new Date(measuredAt) : new Date()
      }
    });

    if (lastMeasurement) {
      const anomalies = checkForAbnormalChanges(lastMeasurement, body);

      for (const anomaly of anomalies) {
        const isPositive = anomaly.metric === 'muscleMass' ? anomaly.changePct > 0 :
          (anomaly.metric === 'bodyFatPct' || anomaly.metric === 'weightKg' ? anomaly.changePct < 0 : false);

        const level: AlertLevel = isPositive ? 'INFO' : anomaly.level;
        const title = isPositive ? `${getMetricLabel(anomaly.metric)}改善良好` : `${getMetricLabel(anomaly.metric)}波动异常`;
        const description = isPositive
          ? `${getMetricLabel(anomaly.metric)}${anomaly.changePct > 0 ? '上升' : '下降'}了 ${Math.abs(anomaly.changePct).toFixed(2)}%，训练效果明显`
          : `${getMetricLabel(anomaly.metric)}在短时间内${anomaly.changePct > 0 ? '上升' : '下降'}了 ${Math.abs(anomaly.changePct).toFixed(2)}%，请关注`;

        await prisma.alert.create({
          data: {
            memberId,
            userId: user.id,
            title,
            description,
            level,
            metric: anomaly.metric,
            oldValue: anomaly.oldValue,
            newValue: anomaly.newValue,
            changePct: anomaly.changePct
          }
        });
      }
    }

    return json(newMeasurement);
  } catch (e: any) {
    console.error('Create measurement error:', e);
    throw error(e.status || 500, e.message || '创建体测数据失败');
  }
};
