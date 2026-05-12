import { prisma } from './prisma';

export async function createAuditLog(data: {
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        oldValues: data.oldValues ? JSON.stringify(data.oldValues) : null,
        newValues: data.newValues ? JSON.stringify(data.newValues) : null,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
}

export const AuditActions = {
  USER_LOGIN: 'USER_LOGIN',
  USER_LOGOUT: 'USER_LOGOUT',
  WORK_ORDER_CREATED: 'WORK_ORDER_CREATED',
  WORK_ORDER_UPDATED: 'WORK_ORDER_UPDATED',
  WORK_ORDER_STATUS_CHANGED: 'WORK_ORDER_STATUS_CHANGED',
  WORK_ORDER_ASSIGNED: 'WORK_ORDER_ASSIGNED',
  WORK_ORDER_CLAIMED: 'WORK_ORDER_CLAIMED',
  WORK_ORDER_COMPLETED: 'WORK_ORDER_COMPLETED',
  WORK_ORDER_REWORKED: 'WORK_ORDER_REWORKED',
  PARTS_REQUESTED: 'PARTS_REQUESTED',
  PARTS_APPROVED: 'PARTS_APPROVED',
  SLA_ESCALATED: 'SLA_ESCALATED',
  EVALUATION_SUBMITTED: 'EVALUATION_SUBMITTED',
  EVALUATION_DISPUTED: 'EVALUATION_DISPUTED',
};
