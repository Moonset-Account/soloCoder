import type { HttpContext } from '@adonisjs/core/http'
import AuditLog from '#models/audit_log'

export default class AuditLogsController {
  async index({ request, inertia }: HttpContext) {
    const page = request.input('page', 1)
    const limit = request.input('limit', 20)
    const search = request.input('search', '')
    const action = request.input('action', '')
    const targetType = request.input('target_type', '')
    const actorName = request.input('actor_name', '')
    
    let query = AuditLog.query()
    
    if (search) {
      query.whereLike('target_type', `%${search}%`)
        .orWhereLike('target_id', `%${search}%`)
        .orWhereLike('actor_name', `%${search}%`)
    }
    
    if (action) {
      query.where('action', action)
    }
    
    if (targetType) {
      query.where('target_type', targetType)
    }
    
    if (actorName) {
      query.whereLike('actor_name', `%${actorName}%`)
    }
    
    const logs = await query.orderBy('created_at', 'desc').paginate(page, limit)
    
    return inertia.render('audit_logs/index', {
      logs: logs.toJSON(),
      filters: { search, action, targetType, actorName, page, limit },
    })
  }
}
