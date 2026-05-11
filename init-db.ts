import Database from 'better-sqlite3'
import crypto from 'node:crypto'
import fs from 'node:fs'

const db = new Database('./database.sqlite3')

console.log('Creating database tables...')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'operator',
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS remember_me_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tokenable_id INTEGER NOT NULL,
    hash VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    expires_at DATETIME NOT NULL
  )
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS license_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key VARCHAR(255) NOT NULL UNIQUE,
    type VARCHAR(50) NOT NULL DEFAULT 'trial',
    max_devices INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    expires_at DATETIME,
    note TEXT,
    created_by INTEGER,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    license_key_id INTEGER NOT NULL,
    device_id VARCHAR(255) NOT NULL,
    device_name VARCHAR(255),
    device_info TEXT,
    ip_address VARCHAR(50),
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    last_seen_at DATETIME,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS anomalies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    license_key_id INTEGER,
    device_id VARCHAR(255),
    type VARCHAR(50) NOT NULL,
    severity VARCHAR(50) NOT NULL DEFAULT 'medium',
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'open',
    detected_at DATETIME NOT NULL,
    resolved_at DATETIME,
    resolved_by INTEGER,
    resolution_note TEXT,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id INTEGER,
    old_values TEXT,
    new_values TEXT,
    ip_address VARCHAR(50),
    user_agent VARCHAR(500),
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )
`)

console.log('Tables created!')

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex')
  return `$pbkdf2-sha512$1000$${salt}$${hash}`
}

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

console.log('Seeding demo users...')

const insertUser = db.prepare(`
  INSERT INTO users (full_name, email, password, role, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?)
`)

insertUser.run('系统管理员', 'admin@example.com', hashPassword('admin123'), 'admin', currentNow, currentNow)
insertUser.run('审核人员', 'reviewer@example.com', hashPassword('reviewer123'), 'reviewer', currentNow, currentNow)
insertUser.run('操作人员', 'operator@example.com', hashPassword('operator123'), 'operator', currentNow, currentNow)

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
console.log('=== Database initialization complete! ===')
console.log('')
console.log('Demo accounts:')
console.log('  Admin:     admin@example.com / admin123')
console.log('  Reviewer:  reviewer@example.com / reviewer123')
console.log('  Operator:  operator@example.com / operator123')
console.log('')
