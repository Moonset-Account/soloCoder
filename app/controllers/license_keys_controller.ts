import type { HttpContext } from '@adonisjs/core/http'
import LicenseKey from '#models/license_key'
import { v4 as uuidv4 } from 'uuid'
import { DateTime } from 'luxon'
import { AuditService } from '#services/audit_service'

export default class LicenseKeysController {
  async index({ request, inertia, auth }: HttpContext) {
    const page = request.input('page', 1)
    const limit = request.input('limit', 10)
    const search = request.input('search', '')
    const status = request.input('status', '')
    const licenseType = request.input('license_type', '')
    const productName = request.input('product_name', '')
    
    let query = LicenseKey.query().preload('devices')
    
    if (search) {
      query.whereLike('key', `%${search}%`)
        .orWhereLike('product_name', `%${search}%`)
        .orWhereLike('edition', `%${search}%`)
    }
    
    if (status) {
      query.where('status', status)
    }
    
    if (licenseType) {
      query.where('license_type', licenseType)
    }
    
    if (productName) {
      query.whereLike('product_name', `%${productName}%`)
    }
    
    const licenseKeys = await query.orderBy('created_at', 'desc').paginate(page, limit)
    const products = await LicenseKey.query().distinct('product_name').pluck('product_name')
    
    const stats = {
      total: await LicenseKey.query().count('* as total').first(),
      active: await LicenseKey.query().where('status', 'active').count('* as total').first(),
      expired: await LicenseKey.query().where('status', 'expired').count('* as total').first(),
      revoked: await LicenseKey.query().where('status', 'revoked').count('* as total').first(),
    }
    
    return inertia.render('license_keys/index', {
      licenseKeys: licenseKeys.toJSON(),
      products,
      stats,
      filters: { search, status, licenseType, productName, page, limit },
      canEdit: auth.user?.role === 'admin' || auth.user?.role === 'operator',
      canDelete: auth.user?.role === 'admin',
    })
  }

  async generate({ request, response, auth, inertia }: HttpContext) {
    if (auth.user?.role !== 'admin' && auth.user?.role !== 'operator') {
      return response.redirect('back')
    }
    
    const data = request.only(['productName', 'edition', 'licenseType', 'maxDevices', 'expiresAt', 'maxUses', 'notes', 'count'])
    const count = Math.min(parseInt(data.count || '1', 10), 100)
    
    const licenseKeys: LicenseKey[] = []
    
    for (let i = 0; i < count; i++) {
      const licenseKey = await LicenseKey.create({
        key: uuidv4().replace(/-/g, '').toUpperCase().slice(0, 24),
        productName: data.productName || '通用产品',
        edition: data.edition || null,
        licenseType: data.licenseType || 'permanent',
        maxDevices: parseInt(data.maxDevices || '1', 10),
        status: 'active',
        expiresAt: data.expiresAt ? DateTime.fromISO(data.expiresAt) : null,
        maxUses: data.maxUses ? parseInt(data.maxUses, 10) : null,
        notes: data.notes || null,
      })
      
      licenseKeys.push(licenseKey)
      
      await AuditService.log(
        'create',
        'license_key',
        licenseKey.id,
        undefined,
        null,
        licenseKey.toJSON()
      )
    }
    
    return inertia.share({
      flash: {
        success: `成功生成 ${licenseKeys.length} 个激活码`,
      },
    })
  }

  async import({ request, response, auth }: HttpContext) {
    if (auth.user?.role !== 'admin' && auth.user?.role !== 'operator') {
      return response.redirect('back')
    }
    
    const keys = request.input('keys', '')
    const keyList = keys.split(/[\n,;]/).map(k => k.trim()).filter(k => k.length > 0)
    
    const productName = request.input('productName', '导入产品')
    const licenseType = request.input('licenseType', 'permanent')
    const maxDevices = parseInt(request.input('maxDevices', '1'), 10)
    const expiresAt = request.input('expiresAt') ? DateTime.fromISO(request.input('expiresAt')) : null
    
    let imported = 0
    let errors = 0
    
    for (const key of keyList) {
      try {
        const existing = await LicenseKey.query().where('key', key).first()
        if (!existing) {
          await LicenseKey.create({
            key,
            productName,
            licenseType,
            maxDevices,
            status: 'active',
            expiresAt,
          })
          imported++
          
          await AuditService.log(
            'import',
            'license_key',
            null,
            undefined,
            null,
            { key }
          )
        }
      } catch {
        errors++
      }
    }
    
    return response.redirect().back()
  }

  async bulkUpdate({ request, response, auth }: HttpContext) {
    if (auth.user?.role !== 'admin' && auth.user?.role !== 'operator') {
      return response.redirect('back')
    }
    
    const ids = request.input('ids', [])
    const action = request.input('action', '')
    const values = request.input('values', {})
    
    for (const id of ids) {
      const licenseKey = await LicenseKey.find(id)
      if (!licenseKey) continue
      
      const oldValues = licenseKey.toJSON()
      
      switch (action) {
        case 'revoke':
          licenseKey.status = 'revoked'
          break
        case 'ban':
          licenseKey.status = 'banned'
          break
        case 'activate':
          licenseKey.status = 'active'
          break
        case 'update':
          Object.assign(licenseKey, values)
          break
      }
      
      await licenseKey.save()
      
      await AuditService.log(
        'update',
        'license_key',
        licenseKey.id,
        undefined,
        oldValues,
        licenseKey.toJSON()
      )
    }
    
    return response.redirect().back()
  }

  async update({ request, params, response, auth }: HttpContext) {
    if (auth.user?.role !== 'admin' && auth.user?.role !== 'operator') {
      return response.redirect('back')
    }
    
    const licenseKey = await LicenseKey.findOrFail(params.id)
    const oldValues = licenseKey.toJSON()
    
    const data = request.only(['productName', 'edition', 'licenseType', 'maxDevices', 'status', 'expiresAt', 'maxUses', 'notes'])
    
    if (data.expiresAt) {
      licenseKey.expiresAt = DateTime.fromISO(data.expiresAt)
    }
    
    Object.assign(licenseKey, data)
    await licenseKey.save()
    
    await AuditService.log(
      'update',
      'license_key',
      licenseKey.id,
      undefined,
      oldValues,
      licenseKey.toJSON()
    )
    
    return response.redirect().back()
  }

  async destroy({ params, response, auth }: HttpContext) {
    if (auth.user?.role !== 'admin') {
      return response.redirect('back')
    }
    
    const licenseKey = await LicenseKey.findOrFail(params.id)
    const oldValues = licenseKey.toJSON()
    
    await licenseKey.delete()
    
    await AuditService.log(
      'delete',
      'license_key',
      params.id,
      undefined,
      oldValues,
      null
    )
    
    return response.redirect().back()
  }
}
