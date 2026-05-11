import type { HttpContext } from '@adonisjs/core/http'
import Device from '#models/device'
import { AuditService } from '#services/audit_service'

export default class DevicesController {
  async index({ request, inertia, auth }: HttpContext) {
    const page = request.input('page', 1)
    const limit = request.input('limit', 10)
    const search = request.input('search', '')
    const status = request.input('status', '')
    const licenseKeyId = request.input('license_key_id', '')
    
    let query = Device.query().preload('licenseKey')
    
    if (search) {
      query.whereLike('device_id', `%${search}%`)
        .orWhereLike('device_name', `%${search}%`)
        .orWhereLike('os_name', `%${search}%`)
        .orWhereLike('machine_name', `%${search}%`)
    }
    
    if (status) {
      query.where('status', status)
    }
    
    if (licenseKeyId) {
      query.where('license_key_id', licenseKeyId)
    }
    
    const devices = await query.orderBy('created_at', 'desc').paginate(page, limit)
    
    const stats = {
      total: await Device.query().count('* as total').first(),
      active: await Device.query().where('status', 'active').count('* as total').first(),
      banned: await Device.query().where('status', 'banned').count('* as total').first(),
      revoked: await Device.query().where('status', 'revoked').count('* as total').first(),
    }
    
    return inertia.render('devices/index', {
      devices: devices.toJSON(),
      stats,
      filters: { search, status, licenseKeyId, page, limit },
      canBan: auth.user?.role === 'admin' || auth.user?.role === 'operator',
    })
  }

  async ban({ params, response, auth }: HttpContext) {
    if (auth.user?.role !== 'admin' && auth.user?.role !== 'operator') {
      return response.redirect('back')
    }
    
    const device = await Device.findOrFail(params.id)
    const oldValues = device.toJSON()
    
    device.status = 'banned'
    await device.save()
    
    await AuditService.log(
      'ban',
      'device',
      device.id,
      undefined,
      oldValues,
      device.toJSON()
    )
    
    return response.redirect().back()
  }

  async unban({ params, response, auth }: HttpContext) {
    if (auth.user?.role !== 'admin' && auth.user?.role !== 'operator') {
      return response.redirect('back')
    }
    
    const device = await Device.findOrFail(params.id)
    const oldValues = device.toJSON()
    
    device.status = 'active'
    await device.save()
    
    await AuditService.log(
      'unban',
      'device',
      device.id,
      undefined,
      oldValues,
      device.toJSON()
    )
    
    return response.redirect().back()
  }
}
