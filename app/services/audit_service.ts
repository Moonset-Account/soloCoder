import AuditLog from '#models/audit_log'
import type { HttpContext } from '@adonisjs/core/http'

export class AuditService {
  static async log(
    action: AuditLog['action'],
    targetType: string,
    targetId: string | number | null,
    ctx?: HttpContext,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>
  ) {
    await AuditLog.create({
      action,
      targetType,
      targetId: targetId ? String(targetId) : null,
      actorName: ctx?.auth.user?.name || 'system',
      oldValues: oldValues ? JSON.stringify(oldValues) : null,
      newValues: newValues ? JSON.stringify(newValues) : null,
      ipAddress: ctx?.request.ip() || null,
      userAgent: ctx?.request.header('user-agent') || null,
    })
  }
}
