import type { HttpContext } from '@adonisjs/core/http'
import Anomaly from '#models/anomaly'
import { DateTime } from 'luxon'
import { AuditService } from '#services/audit_service'

export default class AnomaliesController {
  async index({ request, inertia, auth }: HttpContext) {
    const page = request.input('page', 1)
    const limit = request.input('limit', 10)
    const search = request.input('search', '')
    const status = request.input('status', '')
    const type = request.input('type', '')
    const severity = request.input('severity', '')
    
    let query = Anomaly.query()
    
    if (search) {
      query.whereLike('code', `%${search}%`)
        .orWhereLike('description', `%${search}%`)
    }
    
    if (status) {
      query.where('status', status)
    }
    
    if (type) {
      query.where('type', type)
    }
    
    if (severity) {
      query.where('severity', severity)
    }
    
    const anomalies = await query.orderBy('created_at', 'desc').paginate(page, limit)
    
    const stats = {
      total: await Anomaly.query().count('* as total').first(),
      open: await Anomaly.query().where('status', 'open').count('* as total').first(),
      investigating: await Anomaly.query().where('status', 'investigating').count('* as total').first(),
      critical: await Anomaly.query().where('severity', 'critical').where('status', '!=', 'resolved').count('* as total').first(),
    }
    
    return inertia.render('anomalies/index', {
      anomalies: anomalies.toJSON(),
      stats,
      filters: { search, status, type, severity, page, limit },
      canResolve: auth.user?.role === 'admin' || auth.user?.role === 'reviewer',
    })
  }

  async resolve({ request, params, response, auth }: HttpContext) {
    if (auth.user?.role !== 'admin' && auth.user?.role !== 'reviewer') {
      return response.redirect('back')
    }
    
    const anomaly = await Anomaly.findOrFail(params.id)
    const oldValues = anomaly.toJSON()
    const resolutionNotes = request.input('notes', '')
    const action = request.input('action', 'resolve')
    
    anomaly.status = action === 'ignore' ? 'ignored' : 'resolved'
    anomaly.resolutionNotes = resolutionNotes
    anomaly.resolvedBy = auth.user?.name || 'system'
    anomaly.resolvedAt = DateTime.now()
    
    await anomaly.save()
    
    await AuditService.log(
      action === 'ignore' ? 'ignore' : 'resolve',
      'anomaly',
      anomaly.id,
      undefined,
      oldValues,
      anomaly.toJSON()
    )
    
    return response.redirect().back()
  }
}
