import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

let db: Database.Database

export function getDatabase(): Database.Database {
  if (db) return db

  const dbPath = path.join(process.cwd(), 'data', 'sample_tracking.db')
  
  // 确保目录存在
  const dataDir = path.dirname(dbPath)
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  initializeTables(db)
  
  return db
}

function initializeTables(db: Database.Database) {
  db.exec(`
    -- 用户表
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'executor')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 样品表
    CREATE TABLE IF NOT EXISTS samples (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sample_code TEXT UNIQUE NOT NULL,
      sample_name TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      country TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit TEXT DEFAULT 'PCS',
      weight DECIMAL(10,2),
      declared_value DECIMAL(10,2),
      sender TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      priority TEXT NOT NULL DEFAULT 'normal',
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- 物流记录表
    CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sample_id INTEGER NOT NULL,
      tracking_number TEXT NOT NULL,
      courier TEXT NOT NULL,
      sender_address TEXT NOT NULL,
      receiver_address TEXT NOT NULL,
      receiver_contact TEXT NOT NULL,
      shipping_date DATE NOT NULL,
      expected_delivery_date DATE,
      actual_delivery_date DATE,
      status TEXT NOT NULL DEFAULT 'shipped',
      notes TEXT,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sample_id) REFERENCES samples(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- 物流节点时间线
    CREATE TABLE IF NOT EXISTS logistics_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL,
      node_type TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      occurred_at DATETIME NOT NULL,
      operator TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id)
    );

    -- 签收反馈表
    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sample_id INTEGER NOT NULL,
      shipment_id INTEGER NOT NULL,
      received_by TEXT NOT NULL,
      received_at DATETIME NOT NULL,
      condition TEXT NOT NULL,
      feedback_note TEXT,
      needs_review INTEGER DEFAULT 0,
      review_status TEXT DEFAULT 'pending',
      reviewed_by INTEGER,
      reviewed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sample_id) REFERENCES samples(id),
      FOREIGN KEY (shipment_id) REFERENCES shipments(id),
      FOREIGN KEY (reviewed_by) REFERENCES users(id)
    );

    -- 任务队列表 (用于批量操作)
    CREATE TABLE IF NOT EXISTS task_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_type TEXT NOT NULL,
      sample_ids TEXT NOT NULL,
      target_status TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      progress INTEGER DEFAULT 0,
      total INTEGER DEFAULT 0,
      error_message TEXT,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- 通知表 (用于超时提醒)
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      sample_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sample_id) REFERENCES samples(id)
    );

    -- 样品历史记录表 (用于回溯)
    CREATE TABLE IF NOT EXISTS sample_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sample_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      old_status TEXT,
      new_status TEXT,
      details TEXT,
      operated_by INTEGER NOT NULL,
      operated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sample_id) REFERENCES samples(id),
      FOREIGN KEY (operated_by) REFERENCES users(id)
    );

    -- 创建索引
    CREATE INDEX IF NOT EXISTS idx_samples_status ON samples(status);
    CREATE INDEX IF NOT EXISTS idx_samples_created_at ON samples(created_at);
    CREATE INDEX IF NOT EXISTS idx_shipments_sample_id ON shipments(sample_id);
    CREATE INDEX IF NOT EXISTS idx_logistics_nodes_shipment_id ON logistics_nodes(shipment_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
    CREATE INDEX IF NOT EXISTS idx_sample_history_sample_id ON sample_history(sample_id);
  `)

  // 插入初始用户
  const usersCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
  if (usersCount.count === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (username, name, role) VALUES (?, ?, ?)
    `)
    insertUser.run('admin', '系统管理员', 'admin')
    insertUser.run('executor', '张三', 'executor')
    insertUser.run('executor2', '李四', 'executor')
  }
}

// 插入示例数据
export function insertSampleData() {
  const db = getDatabase()
  
  // 检查是否已有数据
  const samplesCount = db.prepare('SELECT COUNT(*) as count FROM samples').get() as { count: number }
  if (samplesCount.count > 0) return

  const insertSample = db.prepare(`
    INSERT INTO samples (sample_code, sample_name, customer_name, country, category, description, quantity, unit, weight, declared_value, sender, status, priority, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const insertShipment = db.prepare(`
    INSERT INTO shipments (sample_id, tracking_number, courier, sender_address, receiver_address, receiver_contact, shipping_date, expected_delivery_date, actual_delivery_date, status, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const insertLogisticsNode = db.prepare(`
    INSERT INTO logistics_nodes (shipment_id, node_type, location, description, occurred_at, operator)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  const insertFeedback = db.prepare(`
    INSERT INTO feedbacks (sample_id, shipment_id, received_by, received_at, condition, feedback_note, needs_review, review_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const insertHistory = db.prepare(`
    INSERT INTO sample_history (sample_id, action, old_status, new_status, details, operated_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  // 示例数据 1: 已完成的样品
  const sample1 = insertSample.run(
    'SMP-2026-001',
    '精密仪器样章',
    'TechCorp International',
    'Germany',
    '机械零件',
    '用于德国慕尼黑展会展示',
    2,
    'PCS',
    1.5,
    250.00,
    '张三',
    'completed',
    'high',
    1
  )

  const shipment1 = insertShipment.run(
    sample1.lastInsertRowid as number,
    'DHL1234567890',
    'DHL',
    '上海市浦东新区张江高科技园区',
    '德国慕尼黑市展览中心一号馆',
    'Johann Schmidt (+49 123 456789)',
    '2026-05-01',
    '2026-05-04',
    '2026-05-03',
    'delivered',
    '加急件，客户要求展会前到达',
    1
  )

  insertLogisticsNode.run(
    shipment1.lastInsertRowid as number,
    'pickup',
    '中国上海',
    '已揽收',
    '2026-05-01 09:00:00',
    'DHL'
  )
  insertLogisticsNode.run(
    shipment1.lastInsertRowid as number,
    'transit',
    '中国香港',
    '离开发件地',
    '2026-05-01 18:00:00',
    'DHL'
  )
  insertLogisticsNode.run(
    shipment1.lastInsertRowid as number,
    'transit',
    '德国法兰克福',
    '到达中转地',
    '2026-05-02 06:00:00',
    'DHL'
  )
  insertLogisticsNode.run(
    shipment1.lastInsertRowid as number,
    'delivered',
    '德国慕尼黑',
    '已签收',
    '2026-05-03 10:30:00',
    'Johann Schmidt'
  )

  insertFeedback.run(
    sample1.lastInsertRowid as number,
    shipment1.lastInsertRowid as number,
    'Johann Schmidt',
    '2026-05-03 10:30:00',
    'good',
    '样品完好无损，包装专业',
    0,
    'pending'
  )

  insertHistory.run(
    sample1.lastInsertRowid as number,
    '创建样品',
    null,
    'pending',
    '创建样品记录',
    1
  )
  insertHistory.run(
    sample1.lastInsertRowid as number,
    '安排发货',
    'pending',
    'shipped',
    '创建物流单号 DHL1234567890',
    1
  )
  insertHistory.run(
    sample1.lastInsertRowid as number,
    '签收确认',
    'shipped',
    'completed',
    '客户确认签收',
    1
  )

  // 示例数据 2: 运输中的样品
  const sample2 = insertSample.run(
    'SMP-2026-002',
    '纺织品面料样品',
    'Fashion Design Studio',
    'Italy',
    '纺织面料',
    '春夏新款面料系列',
    10,
    'Yard',
    5.2,
    180.00,
    '张三',
    'shipped',
    'normal',
    2
  )

  const shipment2 = insertShipment.run(
    sample2.lastInsertRowid as number,
    'FEDEX9876543210',
    'FedEx',
    '浙江省杭州市余杭区',
    '意大利米兰市 Via della Moda 123',
    'Maria Rossi (+39 02 1234567)',
    '2026-05-08',
    '2026-05-12',
    null,
    'in_transit',
    '标准快递',
    2
  )

  insertLogisticsNode.run(
    shipment2.lastInsertRowid as number,
    'pickup',
    '中国杭州',
    '已揽收',
    '2026-05-08 14:00:00',
    'FedEx'
  )
  insertLogisticsNode.run(
    shipment2.lastInsertRowid as number,
    'transit',
    '中国上海',
    '离开发件地',
    '2026-05-08 20:00:00',
    'FedEx'
  )
  insertLogisticsNode.run(
    shipment2.lastInsertRowid as number,
    'transit',
    '意大利罗马',
    '到达目的地国家',
    '2026-05-10 02:00:00',
    'FedEx'
  )

  insertHistory.run(
    sample2.lastInsertRowid as number,
    '创建样品',
    null,
    'pending',
    '创建样品记录',
    2
  )
  insertHistory.run(
    sample2.lastInsertRowid as number,
    '安排发货',
    'pending',
    'shipped',
    '创建物流单号 FEDEX9876543210',
    2
  )

  // 示例数据 3: 待发货的样品
  const sample3 = insertSample.run(
    'SMP-2026-003',
    '电子产品样机',
    'Electronics Innovations',
    'USA',
    '电子产品',
    '新款智能手表原型机',
    1,
    'PCS',
    0.3,
    899.00,
    '李四',
    'pending',
    'high',
    3
  )

  insertHistory.run(
    sample3.lastInsertRowid as number,
    '创建样品',
    null,
    'pending',
    '创建样品记录',
    3
  )

  // 示例数据 4: 异常情况（需审核）
  const sample4 = insertSample.run(
    'SMP-2026-004',
    '金属模具样章',
    'Precision Manufacturing',
    'Japan',
    '金属制品',
    '精密铸造模具样品',
    1,
    'PCS',
    12.5,
    1200.00,
    '张三',
    'review',
    'high',
    2
  )

  const shipment4 = insertShipment.run(
    sample4.lastInsertRowid as number,
    'UPS5678901234',
    'UPS',
    '广东省深圳市宝安区',
    '日本东京都千代田区',
    'Yamada Taro (+81 3-1234-5678)',
    '2026-05-03',
    '2026-05-06',
    '2026-05-07',
    'delivered',
    '重型包裹，需要特殊处理',
    2
  )

  insertFeedback.run(
    sample4.lastInsertRowid as number,
    shipment4.lastInsertRowid as number,
    'Yamada Taro',
    '2026-05-07 16:00:00',
    'damaged',
    '外包装有轻微破损，但内部样品完好',
    1,
    'pending'
  )

  insertHistory.run(
    sample4.lastInsertRowid as number,
    '创建样品',
    null,
    'pending',
    '创建样品记录',
    2
  )
  insertHistory.run(
    sample4.lastInsertRowid as number,
    '安排发货',
    'pending',
    'shipped',
    '创建物流单号 UPS5678901234',
    2
  )
  insertHistory.run(
    sample4.lastInsertRowid as number,
    '签收异常',
    'shipped',
    'review',
    '客户反馈包装破损，需要审核',
    2
  )
}
