import type { HttpContext } from '@adonisjs/core/http'
import Alert from '#models/alert'
import { DateTime } from 'luxon'

export default class AlertsController {
  async index({ inertia, request }: HttpContext) {
    const status = request.input('status', 'open')
    const page = request.input('page', 1)
    const limit = 20

    const query = Alert.query()
    if (status !== 'all') {
      query.where('status', status)
    }

    const alerts = await query.orderBy('created_at', 'desc').paginate(page, limit)

    const stats = {
      total: await Alert.query().count('* as total'),
      open: await Alert.query().where('status', 'open').count('* as total'),
      acknowledged: await Alert.query().where('status', 'acknowledged').count('* as total'),
      resolved: await Alert.query().where('status', 'resolved').count('* as total'),
    }

    return inertia.render('alerts/index', {
      alerts: alerts.serialize(),
      stats,
      currentStatus: status,
    })
  }

  async acknowledge({ params, response, session }: HttpContext) {
    const alert = await Alert.findOrFail(params.id)
    alert.status = 'acknowledged'
    alert.acknowledgedBy = 1
    alert.acknowledgedAt = DateTime.now()
    await alert.save()

    session.flash('success', '告警已确认')
    return response.redirect().back()
  }

  async resolve({ params, request, response, session }: HttpContext) {
    const alert = await Alert.findOrFail(params.id)
    const notes = request.input('resolutionNotes')

    alert.status = 'resolved'
    alert.resolvedBy = 1
    alert.resolvedAt = DateTime.now()
    alert.resolutionNotes = notes
    await alert.save()

    session.flash('success', '告警已解决')
    return response.redirect().back()
  }
}
