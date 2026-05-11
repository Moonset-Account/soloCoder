import 'reflect-metadata'
import Database from 'better-sqlite3'
import { v4 as uuidv4 } from 'uuid'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'

const db = new Database('./database.sqlite3')

const scrypt = new Scrypt({
  cost: 16384,
  blockSize: 8,
  parallelization: 1,
  saltSize: 16,
  keyLength: 64,
  maxMemory: 32 * 1024 * 1024,
})

function now(): string {
  return new Date().toISOString().replace('T', ' ').substring(0, 19)
}

function addHours(date: string, hours: number): string {
  const d = new Date(date)
  d.setHours(d.getHours() + hours)
  return d.toISOString().replace('T', ' ').substring(0, 19)
}

function addDays(date: string, days: number): string {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d.toISOString().replace('T', ' ').substring(0, 19)
}

function addMonths(date: string, months: number): string {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d.toISOString().replace('T', ' ').substring(0, 19)
}

function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c == 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

const currentNow = now()

console.log('Clearing existing data...')
db.exec('DELETE FROM audit_logs')
db.exec('DELETE FROM anomalies')
db.exec('DELETE FROM devices')
db.exec('DELETE FROM license_keys')
db.exec('DELETE FROM remember_me_tokens')
db.exec('DELETE FROM users')

console.log('Seeding demo users...')

const insertUser = db.prepare(`
  INSERT INTO users (full_name, email, password, role, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?)
`)

async function seed() {
  const adminHash = await scrypt.make('admin123')
  const reviewerHash = await scrypt.make('reviewer123')
  const operatorHash = await scrypt.make('operator123')

  console.log('Generated hashes:')
  console.log('  admin123:', adminHash)
  console.log('  reviewer123:', reviewerHash)
  console.log('  operator123:', operatorHash)

  insertUser.run('系统管理员', 'admin@example.com', adminHash, 'admin', currentNow, currentNow)
  insertUser.run('审核人员', 'reviewer@example.com', reviewerHash, 'reviewer', currentNow, currentNow)
  insertUser.run('操作人员', 'operator@example.com', operatorHash, 'operator', currentNow, currentNow)

  console.log('Seeding license keys...')

  const insertLicense = db.prepare(`
    INSERT INTO license_keys (key, type, max_devices, status, expires_at, note, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const licenseTypes = ['trial', 'monthly', 'annual', 'perpetual']
  const statuses = ['active', 'inactive', 'expired', 'revoked', 'banned']

  for (let i = 0; i < 20; i++) {
    const type = licenseTypes[i % licenseTypes.length]
    const status = i < 12 ? 'active' : statuses[i % statuses.length]
    
    let expiresAt = null
    if (type === 'trial') {
      expiresAt = addDays(currentNow, 14 - i)
    } else if (type === 'monthly') {
      expiresAt = addMonths(currentNow, 1)
    } else if (type === 'annual') {
      expiresAt = addMonths(currentNow, 12)
    }
    
    insertLicense.run(
      `LK-${uuid().substring(0, 8).toUpperCase()}${String(i + 1).padStart(4, '0')}`,
      type,
      i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1,
      status,
      status === 'expired' ? addDays(currentNow, -i) : expiresAt,
      `测试激活码 ${i + 1}`,
      1,
      addHours(currentNow, -i),
      addHours(currentNow, -i)
    )
  }

  console.log('Seeding devices...')

  const insertDevice = db.prepare(`
    INSERT INTO devices (license_key_id, device_id, device_name, device_info, ip_address, status, last_seen_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const deviceNames = ['MacBook Pro 14"', 'Windows PC', 'Ubuntu Server', 'iMac 27"', 'Lenovo ThinkPad']
  for (let i = 0; i < 15; i++) {
    const licenseKeyId = (i % 12) + 1
    const isBanned = i > 12
    
    insertDevice.run(
      licenseKeyId,
      uuid(),
      deviceNames[i % deviceNames.length],
      JSON.stringify({
        os: i % 2 === 0 ? 'macOS 14.0' : 'Windows 11',
        architecture: 'x64',
        hostname: `device-${i + 1}`,
      }),
      `192.168.1.${100 + i}`,
      isBanned ? 'banned' : 'active',
      addHours(currentNow, -(i * 0.5)),
      addDays(currentNow, -i),
      addDays(currentNow, -i)
    )
  }

  console.log('Seeding anomalies...')

  const insertAnomaly = db.prepare(`
    INSERT INTO anomalies (license_key_id, device_id, type, severity, description, status, detected_at, resolved_at, resolved_by, resolution_note, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const anomalyTypes = ['device_limit_exceeded', 'unusual_location', 'multiple_registrations', 'tampering_detected', 'license_expired']
  const severities = ['low', 'medium', 'high', 'critical']
  const anomalyStatuses = ['open', 'investigating', 'resolved', 'ignored']

  for (let i = 0; i < 15; i++) {
    const status = i < 10 ? 'open' : anomalyStatuses[i % anomalyStatuses.length]
    
    insertAnomaly.run(
      (i % 20) + 1,
      uuid(),
      anomalyTypes[i % anomalyTypes.length],
      severities[i % severities.length],
      `异常事件描述 #${i + 1}: 检测到潜在的授权违规行为`,
      status,
      addHours(currentNow, -(i * 2)),
      status === 'resolved' ? addHours(currentNow, -i) : null,
      status === 'resolved' ? 2 : null,
      status === 'resolved' ? '已确认无威胁，关闭事件' : null,
      addHours(currentNow, -(i * 2)),
      addHours(currentNow, -(i * 2))
    )
  }

  console.log('Seeding audit logs...')

  const insertAuditLog = db.prepare(`
    INSERT INTO audit_logs (user_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const actions = ['created', 'updated', 'deleted', 'activated', 'deactivated', 'revoked', 'banned', 'unbanned']
  const resourceTypes = ['license_key', 'device', 'anomaly', 'user']

  for (let i = 0; i < 30; i++) {
    const action = actions[i % actions.length]
    const resourceType = resourceTypes[i % resourceTypes.length]
    
    insertAuditLog.run(
      (i % 3) + 1,
      action,
      resourceType,
      (i % 20) + 1,
      i % 2 === 0 ? JSON.stringify({ status: 'active' }) : null,
      i % 2 === 0 ? JSON.stringify({ status: 'revoked' }) : null,
      `10.0.0.${1 + (i % 10)}`,
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      addHours(currentNow, -(i * 0.25)),
      addHours(currentNow, -(i * 0.25))
    )
  }

  db.close()

  console.log('')
  console.log('=== Demo data seeded successfully! ===')
  console.log('')
  console.log('Demo accounts:')
  console.log('  Admin:     admin@example.com / admin123')
  console.log('  Reviewer:  reviewer@example.com / reviewer123')
  console.log('  Operator:  operator@example.com / operator123')
  console.log('')
}

seed().catch(console.error)
