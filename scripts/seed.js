import Database from 'better-sqlite3'
import fs from 'fs'
import path from 'path'

const dbPath = path.resolve('./data/database.db')
const dbDir = path.dirname(dbPath)

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

console.log('正在初始化数据库...')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'worker',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS product_specs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    variety TEXT NOT NULL,
    spec_name TEXT NOT NULL,
    unit_weight REAL NOT NULL,
    package_count INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    description TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT UNIQUE NOT NULL,
    spec_id INTEGER NOT NULL,
    spec_name TEXT NOT NULL,
    total_weight REAL NOT NULL,
    calculated_count INTEGER NOT NULL,
    actual_count INTEGER,
    deviation REAL,
    unit_price REAL NOT NULL,
    total_amount REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'weighing',
    operator_id INTEGER NOT NULL,
    operator_name TEXT NOT NULL,
    locked_at TEXT,
    printed_at TEXT,
    completed_at TEXT,
    exception_reason TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (spec_id) REFERENCES product_specs(id),
    FOREIGN KEY (operator_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS print_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    order_no TEXT NOT NULL,
    print_count INTEGER NOT NULL DEFAULT 1,
    reprint_count INTEGER NOT NULL DEFAULT 0,
    last_printed_at TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    error_message TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );
`)

console.log('表已创建')

function hashPassword(password) {
  let hash = 0
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return 'hash_' + Math.abs(hash).toString(16)
}

function now() {
  return new Date().toISOString()
}

function daysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

function generateOrderNo() {
  const date = new Date()
  const dateStr = date.getFullYear().toString() + 
    (date.getMonth() + 1).toString().padStart(2, '0') + 
    date.getDate().toString().padStart(2, '0')
  const random = Math.floor(Math.random() * 90000) + 10000
  return `WH${dateStr}${random}`
}

console.log('清理旧数据...')
db.exec(`
  DELETE FROM print_tasks;
  DELETE FROM orders;
  DELETE FROM product_specs;
  DELETE FROM user_sessions;
  DELETE FROM users;
`)

console.log('插入用户数据...')
const insertUser = db.prepare(`
  INSERT INTO users (username, password, name, role, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?)
`)

const adminResult = insertUser.run('admin', hashPassword('admin123'), '张管理员', 'admin', now(), now())
const adminId = adminResult.lastInsertRowid

const workerResult = insertUser.run('worker', hashPassword('worker123'), '李工人', 'worker', now(), now())
const workerId = workerResult.lastInsertRowid

console.log('插入产品规格数据...')
const insertSpec = db.prepare(`
  INSERT INTO product_specs (name, variety, spec_name, unit_weight, package_count, unit_price, description, is_active, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)

const specs = [
  { name: '红富士苹果', variety: '红富士', specName: '10斤装', unitWeight: 5.0, packageCount: 10, unitPrice: 3.5, description: '精选红富士苹果，每箱10个', isActive: 1 },
  { name: '红富士苹果', variety: '红富士', specName: '5斤装', unitWeight: 2.5, packageCount: 5, unitPrice: 3.8, description: '精选红富士苹果，每箱5个', isActive: 1 },
  { name: '冰糖心苹果', variety: '冰糖心', specName: '8斤装', unitWeight: 4.0, packageCount: 8, unitPrice: 5.5, description: '新疆阿克苏冰糖心苹果', isActive: 1 },
  { name: '花牛苹果', variety: '花牛', specName: '12斤装', unitWeight: 6.0, packageCount: 12, unitPrice: 4.2, description: '甘肃天水花牛苹果', isActive: 1 },
  { name: '黄金帅苹果', variety: '黄金帅', specName: '6斤装', unitWeight: 3.0, packageCount: 6, unitPrice: 4.0, description: '黄金帅黄苹果', isActive: 0 },
]

const specIds = []
for (const spec of specs) {
  const result = insertSpec.run(
    spec.name, spec.variety, spec.specName, spec.unitWeight,
    spec.packageCount, spec.unitPrice, spec.description,
    spec.isActive, now(), now()
  )
  specIds.push(result.lastInsertRowid)
}

console.log('插入订单数据...')
const insertOrder = db.prepare(`
  INSERT INTO orders (order_no, spec_id, spec_name, total_weight, calculated_count, actual_count, deviation, unit_price, total_amount, status, operator_id, operator_name, locked_at, printed_at, completed_at, exception_reason, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)

const insertPrintTask = db.prepare(`
  INSERT INTO print_tasks (order_id, order_no, print_count, reprint_count, last_printed_at, status, error_message, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`)

const ordersData = [
  { specIdx: 0, weight: 50.2, count: 10, status: 'completed', daysAgo: 0, withPrint: true },
  { specIdx: 0, weight: 45.5, count: 9, status: 'printed', daysAgo: 0, withPrint: true },
  { specIdx: 1, weight: 20.3, count: 8, status: 'locked', daysAgo: 0, withPrint: false },
  { specIdx: 2, weight: 32.8, count: 8, status: 'weighing', daysAgo: 0, withPrint: false },
  { specIdx: 0, weight: 55.1, count: 11, status: 'exception', daysAgo: 0, withPrint: false, reason: '重量偏差过大，需要重新称重' },
  { specIdx: 3, weight: 48.5, count: 8, status: 'completed', daysAgo: 1, withPrint: true },
  { specIdx: 1, weight: 22.6, count: 9, status: 'printed', daysAgo: 1, withPrint: true },
  { specIdx: 2, weight: 36.2, count: 9, status: 'locked', daysAgo: 1, withPrint: false },
  { specIdx: 0, weight: 52.0, count: 10, status: 'completed', daysAgo: 2, withPrint: true },
  { specIdx: 3, weight: 54.7, count: 9, status: 'exception', daysAgo: 2, withPrint: false, reason: '产品规格选择错误' },
]

for (let i = 0; i < ordersData.length; i++) {
  const order = ordersData[i]
  const spec = specs[order.specIdx]
  const specId = specIds[order.specIdx]
  const calculatedCount = Math.round(order.weight / spec.unitWeight)
  const actualCount = order.count || calculatedCount
  const deviation = order.weight - (actualCount * spec.unitWeight)
  const totalAmount = actualCount * spec.unitPrice
  
  const createdAt = daysAgo(order.daysAgo)
  
  const lockedAt = ['locked', 'printed', 'completed', 'exception'].includes(order.status) ? createdAt : null
  const printedAt = ['printed', 'completed'].includes(order.status) ? createdAt : null
  const completedAt = order.status === 'completed' ? createdAt : null
  
  const result = insertOrder.run(
    generateOrderNo(),
    specId,
    spec.specName,
    order.weight,
    calculatedCount,
    actualCount,
    deviation,
    spec.unitPrice,
    totalAmount,
    order.status,
    i % 2 === 0 ? adminId : workerId,
    i % 2 === 0 ? '张管理员' : '李工人',
    lockedAt,
    printedAt,
    completedAt,
    order.reason || null,
    createdAt,
    createdAt
  )
  
  const orderId = result.lastInsertRowid
  
  if (order.withPrint) {
    insertPrintTask.run(
      orderId,
      '',
      1,
      i % 3 === 0 ? 1 : 0,
      printedAt,
      'printed',
      null,
      createdAt,
      createdAt
    )
  }
}

console.log('✅ 种子数据填充完成！')
console.log('')
console.log('演示账号：')
console.log('  管理员: admin / admin123')
console.log('  执行者: worker / worker123')
console.log('')

db.close()
