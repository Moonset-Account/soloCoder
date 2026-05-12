import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { WorkOrderStatus, UserRole } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Token无效' }, { status: 401 });
    }

    const { userId, role } = payload;

    let whereClause = {};
    if (role === UserRole.STUDENT) {
      whereClause = { creatorId: userId };
    } else if (role === UserRole.MAINTENANCE_WORKER) {
      whereClause = { assigneeId: userId };
    } else if (role === UserRole.DORM_MANAGER) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { buildingId: true },
      });
      if (user?.buildingId) {
        whereClause = { buildingId: user.buildingId };
      }
    }

    const [totalOrders, pendingOrders, inProgressOrders, completedOrders, recentOrders] =
      await Promise.all([
        prisma.workOrder.count({ where: whereClause }),
        prisma.workOrder.count({ where: { ...whereClause, status: WorkOrderStatus.PENDING } }),
        prisma.workOrder.count({ where: { ...whereClause, status: WorkOrderStatus.IN_PROGRESS } }),
        prisma.workOrder.count({ where: { ...whereClause, status: WorkOrderStatus.COMPLETED } }),
        prisma.workOrder.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            createdAt: true,
          },
        }),
      ]);

    return NextResponse.json({
      stats: {
        totalOrders,
        pendingOrders,
        inProgressOrders,
        completedOrders,
      },
      recentOrders,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: '获取数据失败' }, { status: 500 });
  }
}
