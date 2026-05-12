import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { createAuditLog, AuditActions } from '@/lib/audit';
import { WorkOrderStatus } from '@prisma/client';

export async function PATCH(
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

    const { status } = await request.json();

    if (!Object.values(WorkOrderStatus).includes(status as WorkOrderStatus)) {
      return NextResponse.json({ error: '无效的状态' }, { status: 400 });
    }

    const workOrder = await prisma.workOrder.findUnique({
      where: { id: params.id },
    });

    if (!workOrder) {
      return NextResponse.json({ error: '工单不存在' }, { status: 404 });
    }

    const updatedWorkOrder = await prisma.workOrder.update({
      where: { id: params.id },
      data: { status: status as WorkOrderStatus },
    });

    const statusDescriptions: Record<string, string> = {
      ASSIGNED: '工单已分配',
      IN_PROGRESS: '开始维修',
      COMPLETED: '维修完成',
      VERIFIED: '已验收',
      CANCELLED: '工单已取消',
    };

    await prisma.workOrderTimeline.create({
      data: {
        workOrderId: params.id,
        status: status as WorkOrderStatus,
        userId: payload.userId,
        description: statusDescriptions[status] || `状态更新为 ${status}`,
      },
    });

    await createAuditLog({
      userId: payload.userId,
      action: AuditActions.WORK_ORDER_STATUS_CHANGED,
      entityType: 'WorkOrder',
      entityId: params.id,
    });

    return NextResponse.json(updatedWorkOrder);
  } catch (error) {
    console.error('Error updating work order status:', error);
    return NextResponse.json(
      { error: '更新状态失败' },
      { status: 500 }
    );
  }
}
