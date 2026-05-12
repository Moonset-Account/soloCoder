import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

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

    const partUsage = await prisma.partUsage.findUnique({
      where: { id: params.id },
      include: { part: true },
    });

    if (!partUsage) {
      return NextResponse.json({ error: '申请不存在' }, { status: 404 });
    }

    if (partUsage.status !== 'PENDING') {
      return NextResponse.json({ error: '该申请已处理' }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.partUsage.update({
        where: { id: params.id },
        data: {
          status: 'APPROVED',
          approvedById: payload.userId,
          approvedAt: new Date(),
        },
      }),
      prisma.part.update({
        where: { id: partUsage.partId },
        data: {
          currentStock: {
            decrement: partUsage.quantity,
          },
        },
      }),
    ]);

    await createAuditLog({
      userId: payload.userId,
      action: 'PARTS_APPROVED',
      entityType: 'PartUsage',
      entityId: params.id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error approving part request:', error);
    return NextResponse.json(
      { error: '审批失败' },
      { status: 500 }
    );
  }
}
