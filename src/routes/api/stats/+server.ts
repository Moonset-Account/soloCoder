import type { RequestHandler } from './$types';
import prisma from '$lib/prisma';
import { json } from '@sveltejs/kit';

export const GET: RequestHandler = async () => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalRabbits,
      activeRabbits,
      totalRecords,
      recordsToday,
      recordsThisWeek,
      pendingAlerts,
      criticalAlerts,
      warningAlerts
    ] = await Promise.all([
      prisma.rabbit.count(),
      prisma.rabbit.count({ where: { status: 'ACTIVE' } }),
      prisma.weightRecord.count(),
      prisma.weightRecord.count({
        where: {
          recordedAt: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate())
          }
        }
      }),
      prisma.weightRecord.count({
        where: { recordedAt: { gte: sevenDaysAgo } }
      }),
      prisma.alert.count({ where: { status: 'PENDING' } }),
      prisma.alert.count({ where: { level: 'CRITICAL', status: 'PENDING' } }),
      prisma.alert.count({ where: { level: 'WARNING', status: 'PENDING' } })
    ]);

    const weightTrend = await prisma.weightRecord.groupBy({
      by: ['recordedAt'],
      _avg: { weight: true },
      where: { recordedAt: { gte: thirtyDaysAgo } },
      orderBy: { recordedAt: 'asc' }
    });

    return json({
      success: true,
      data: {
        overview: {
          totalRabbits,
          activeRabbits,
          totalRecords,
          recordsToday,
          recordsThisWeek
        },
        alerts: {
          pending: pendingAlerts,
          critical: criticalAlerts,
          warning: warningAlerts
        },
        weightTrend
      }
    });
  } catch (error) {
    return json({ success: false, error: '获取统计数据失败' }, { status: 500 });
  }
};
