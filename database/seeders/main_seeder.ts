import { BaseSeeder } from '@adonisjs/lucid/seeders'
import User from '#models/user'
import LicenseKey from '#models/license_key'
import Device from '#models/device'
import Anomaly from '#models/anomaly'
import AuditLog from '#models/audit_log'
import hash from '@adonisjs/core/services/hash'
import { DateTime } from 'luxon'
import { v4 as uuidv4 } from 'uuid'

export default class extends BaseSeeder {
  async run() {
    await this.createUsers()
    await this.createLicenseKeys()
    await this.createDevices()
    await this.createAnomalies()
    await this.createAuditLogs()
  }

  private async createUsers() {
    await User.createMany([
      {
        name: '系统管理员',
        email: 'admin@demo.com',
        password: await hash.make('password'),
        role: 'admin',
      },
      {
        name: '张审核',
        email: 'reviewer@demo.com',
        password: await hash.make('password'),
        role: 'reviewer',
      },
      {
        name: '李操作',
        email: 'operator@demo.com',
        password: await hash.make('password'),
        role: 'operator',
      },
    ])
  }

  private async createLicenseKeys() {
    const products = ['AutoCode Pro', 'DesignMaster', 'DevToolKit', 'SecureVPN', 'MediaStudio']
    const editions = ['专业版', '企业版', '个人版', '学生版']
    const types: LicenseKey['licenseType'][] = ['permanent', 'subscription', 'trial']
    const statuses: LicenseKey['status'][] = ['active', 'active', 'active', 'inactive', 'expired', 'revoked']
    
    const keys: Partial<LicenseKey>[] = []
    
    for (let i = 0; i < 20; i++) {
      const type = types[Math.floor(Math.random() * types.length)]
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      
      keys.push({
        key: uuidv4().replace(/-/g, '').toUpperCase().slice(0, 24),
        productName: products[Math.floor(Math.random() * products.length)],
        edition: editions[Math.floor(Math.random() * editions.length)],
        licenseType: type,
        maxDevices: Math.floor(Math.random() * 5) + 1,
        status,
        expiresAt: type !== 'permanent' ? DateTime.now().plus({ days: Math.floor(Math.random() * 365) }) : null,
        maxUses: type === 'trial' ? Math.floor(Math.random() * 50) + 10 : null,
        usedCount: Math.floor(Math.random() * 100),
        notes: `示例激活码 #${i + 1}`,
      })
    }
    
    await LicenseKey.createMany(keys)
  }

  private async createDevices() {
    const licenseKeys = await LicenseKey.query().where('status', 'active').limit(10)
    const osNames = ['Windows 11', 'macOS Sonoma', 'Ubuntu 24.04', 'Windows 10', 'macOS Ventura']
    
    for (const licenseKey of licenseKeys) {
      const deviceCount = Math.floor(Math.random() * licenseKey.maxDevices) + 1
      
      for (let i = 0; i < deviceCount; i++) {
        await Device.create({
          licenseKeyId: licenseKey.id,
          deviceId: uuidv4().replace(/-/g, '').slice(0, 16),
          deviceName: `设备${i + 1}-${licenseKey.productName}`,
          osName: osNames[Math.floor(Math.random() * osNames.length)],
          osVersion: String(Math.floor(Math.random() * 10) + 1),
          machineName: `DESKTOP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
          status: Math.random() > 0.2 ? 'active' : 'banned',
          lastHeartbeat: DateTime.now().minus({ hours: Math.floor(Math.random() * 24) }),
          firstActivatedAt: DateTime.now().minus({ days: Math.floor(Math.random() * 30) }),
        })
      }
    }
  }

  private async createAnomalies() {
    const types: Anomaly['type'][] = [
      'unusual_device_count',
      'rapid_activations',
      'geographic_anomaly',
      'tampering_attempt',
      'expired_activation',
      'other',
    ]
    const severities: Anomaly['severity'][] = ['low', 'medium', 'high', 'critical']
    const statuses: Anomaly['status'][] = ['open', 'investigating', 'resolved', 'ignored']
    
    const descriptions: Record<string, string> = {
      unusual_device_count: '检测到超出授权限制的设备数量',
      rapid_activations: '短时间内出现多次激活尝试',
      geographic_anomaly: '检测到地理位置异常变化',
      tampering_attempt: '检测到可能的篡改行为',
      expired_activation: '已过期激活码仍在尝试激活',
      other: '其他类型的异常活动',
    }
    
    const anomalies: Partial<Anomaly>[] = []
    
    for (let i = 0; i < 15; i++) {
      const type = types[Math.floor(Math.random() * types.length)]
      const severity = severities[Math.floor(Math.random() * severities.length)]
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      
      anomalies.push({
        code: `ANM-${String(i + 1).padStart(6, '0')}`,
        type,
        severity,
        status,
        description: descriptions[type],
        metadata: {
          source: 'automated_check',
          checkVersion: '1.0.0',
        },
        resolvedAt: status === 'resolved' || status === 'ignored' ? DateTime.now().minus({ hours: Math.floor(Math.random() * 72) }) : null,
        resolvedBy: status === 'resolved' || status === 'ignored' ? '系统管理员' : null,
        resolutionNotes: status === 'resolved' ? '已确认是误报，已解除封锁' : null,
      })
    }
    
    await Anomaly.createMany(anomalies)
  }

  private async createAuditLogs() {
    const actions: AuditLog['action'][] = [
      'create', 'read', 'update', 'delete', 'ban', 'unban',
      'revoke', 'activate', 'import', 'export', 'resolve', 'ignore',
    ]
    const targetTypes = ['license_key', 'device', 'anomaly', 'user', 'system']
    const actors = ['系统管理员', '张审核', '李操作', 'system']
    
    const logs: Partial<AuditLog>[] = []
    
    for (let i = 0; i < 30; i++) {
      const action = actions[Math.floor(Math.random() * actions.length)]
      const targetType = targetTypes[Math.floor(Math.random() * targetTypes.length)]
      const actor = actors[Math.floor(Math.random() * actors.length)]
      
      logs.push({
        action,
        targetType,
        targetId: String(Math.floor(Math.random() * 100) + 1),
        actorName: actor,
        oldValues: JSON.stringify({ oldValue: 'previous' }),
        newValues: JSON.stringify({ newValue: 'current' }),
        ipAddress: `10.0.0.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      })
    }
    
    await AuditLog.createMany(logs)
  }
}
