import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { createAuditLog, AuditActions } from '@/lib/audit';
import { WorkOrderStatus } from '@prisma/client';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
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

    if (payload.role !== 'MAINTENANCE_WORKER') {
      return NextResponse.json({ error: '无权接单' }, { status: 403 });
    }

    const workOrder = await prisma.workOrder.findUnique({
      where: { id: params.id },
    });

    if (!workOrder) {
      return NextResponse.json({ error: '工单不存在' }, { status: 404 });
    }

    if (workOrder.assigneeId) {
      return NextResponse.json({ error: '工单已被接单' }, { status: 400 });
    }

    const updatedWorkOrder = await prisma.workOrder.update({
      where: { id: params.id },
      data: {
        assigneeId: payload.userId,
        status: WorkOrderStatus.ASSIGNED,
      },
    });

    await prisma.workOrderTimeline.create({
      data: {
        workOrderId: params.id,
        status: WorkOrderStatus.ASSIGNED,
        userId: payload.userId,
        description: '师傅已接单',
      },
    });

    await createAuditLog({
      userId: payload.userId,
      action: AuditActions.WORK_ORDER_CLAIMED,
      entityType: 'WorkOrder',
      entityId: params.id,
    });

    return NextResponse.json(updatedWorkOrder);
  } catch (error) {
    console.error('Error claiming work order:', error);
    return NextResponse.json(
      { error: '接单失败' },
      { status: 500 }
    );
  }
}
