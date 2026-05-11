import { db } from '../utils/database'

export default defineNitroPlugin(() => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      unit TEXT NOT NULL,
      safety_stock INTEGER NOT NULL DEFAULT 0,
      max_stock INTEGER NOT NULL DEFAULT 0,
      unit_cost REAL NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_no TEXT UNIQUE NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      received_quantity INTEGER NOT NULL DEFAULT 0,
      defective_quantity INTEGER NOT NULL DEFAULT 0,
      supplier TEXT NOT NULL,
      origin_country TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      expected_arrival TEXT,
      actual_arrival TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      batch_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      location TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (batch_id) REFERENCES batches(id)
    );

    CREATE TABLE IF NOT EXISTS inventory_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      batch_id INTEGER,
      type TEXT NOT NULL,
      change_quantity INTEGER NOT NULL,
      remaining_quantity INTEGER NOT NULL,
      reason TEXT,
      operator_id INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (batch_id) REFERENCES batches(id),
      FOREIGN KEY (operator_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS logistics_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id INTEGER NOT NULL,
      node_type TEXT NOT NULL,
      location TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      timestamp TEXT,
      operator TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (batch_id) REFERENCES batches(id)
    );

    CREATE TABLE IF NOT EXISTS stock_takings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      batch_id INTEGER,
      expected_quantity INTEGER NOT NULL,
      actual_quantity INTEGER NOT NULL,
      difference INTEGER NOT NULL,
      reason TEXT,
      operator_id INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (batch_id) REFERENCES batches(id),
      FOREIGN KEY (operator_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS replenishment_suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      suggested_quantity INTEGER NOT NULL,
      reason TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS cost_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (batch_id) REFERENCES batches(id)
    );
  `)

  const users = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
  if (users.count === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (username, password, role, name)
      VALUES (?, ?, ?, ?)
    `)

    insertUser.run('admin', 'admin123', 'admin', '系统管理员')
    insertUser.run('warehouse', 'warehouse123', 'warehouse', '仓库管理员')
    insertUser.run('operator', 'operator123', 'operator', '执行人员')
  }

  const products = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number }
  if (products.count === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (sku, name, category, unit, safety_stock, max_stock, unit_cost)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const sampleProducts = [
      { sku: 'SKU001', name: '跨境电商手机壳', category: '电子产品配件', unit: '个', safety_stock: 100, max_stock: 500, unit_cost: 5.5 },
      { sku: 'SKU002', name: '蓝牙耳机', category: '电子产品', unit: '副', safety_stock: 50, max_stock: 200, unit_cost: 45.0 },
      { sku: 'SKU003', name: '无线充电器', category: '电子产品', unit: '个', safety_stock: 80, max_stock: 300, unit_cost: 28.0 },
      { sku: 'SKU004', name: '数据线套装', category: '电子产品配件', unit: '套', safety_stock: 150, max_stock: 600, unit_cost: 8.5 },
      { sku: 'SKU005', name: '智能手表', category: '电子产品', unit: '块', safety_stock: 30, max_stock: 100, unit_cost: 150.0 }
    ]

    sampleProducts.forEach(p => insertProduct.run(p.sku, p.name, p.category, p.unit, p.safety_stock, p.max_stock, p.unit_cost))
  }

  const batches = db.prepare('SELECT COUNT(*) as count FROM batches').get() as { count: number }
  if (batches.count === 0) {
    const insertBatch = db.prepare(`
      INSERT INTO batches (batch_no, product_id, quantity, received_quantity, defective_quantity, supplier, origin_country, status, expected_arrival, actual_arrival)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const insertNode = db.prepare(`
      INSERT INTO logistics_nodes (batch_id, node_type, location, status, timestamp, operator, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const insertInventory = db.prepare(`
      INSERT INTO inventory (product_id, batch_id, quantity, location)
      VALUES (?, ?, ?, ?)
    `)

    const insertRecord = db.prepare(`
      INSERT INTO inventory_records (product_id, batch_id, type, change_quantity, remaining_quantity, reason, operator_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const sampleBatches = [
      { batch_no: 'BATCH20260501001', product_id: 1, quantity: 300, received_quantity: 295, defective_quantity: 5, supplier: '深圳供应商A', origin_country: '中国', status: 'received', expected_arrival: '2026-05-05', actual_arrival: '2026-05-04' },
      { batch_no: 'BATCH20260501002', product_id: 2, quantity: 150, received_quantity: 150, defective_quantity: 0, supplier: '东莞供应商B', origin_country: '中国', status: 'in_transit', expected_arrival: '2026-05-10', actual_arrival: null },
      { batch_no: 'BATCH20260501003', product_id: 3, quantity: 200, received_quantity: 0, defective_quantity: 0, supplier: '广州供应商C', origin_country: '中国', status: 'customs', expected_arrival: '2026-05-12', actual_arrival: null },
      { batch_no: 'BATCH20260501004', product_id: 4, quantity: 400, received_quantity: 390, defective_quantity: 10, supplier: '苏州供应商D', origin_country: '中国', status: 'received', expected_arrival: '2026-04-28', actual_arrival: '2026-04-27' },
      { batch_no: 'BATCH20260501005', product_id: 5, quantity: 80, received_quantity: 0, defective_quantity: 0, supplier: '上海供应商E', origin_country: '中国', status: 'abnormal', expected_arrival: '2026-05-03', actual_arrival: null }
    ]

    sampleBatches.forEach((b, index) => {
      const result = insertBatch.run(b.batch_no, b.product_id, b.quantity, b.received_quantity, b.defective_quantity, b.supplier, b.origin_country, b.status, b.expected_arrival, b.actual_arrival)
      const batchId = result.lastInsertRowid as number

      const nodeTypes = [
        { type: 'export_customs', location: '中国深圳海关', status: 'completed', timestamp: '2026-05-01 10:00:00', operator: '张海关', notes: '出口清关完成' },
        { type: 'loading', location: '深圳盐田港', status: 'completed', timestamp: '2026-05-02 08:00:00', operator: '李码头', notes: '装船完成' },
        { type: 'transport', location: '国际航线', status: 'in_progress', timestamp: null, operator: null, notes: '运输中' }
      ]

      if (index === 0) {
        nodeTypes.push({ type: 'import_customs', location: '美国洛杉矶海关', status: 'completed', timestamp: '2026-05-03 14:00:00', operator: 'Smith海关', notes: '进口清关完成' })
        nodeTypes.push({ type: 'delivery', location: '洛杉矶仓库', status: 'completed', timestamp: '2026-05-04 09:00:00', operator: '王仓库', notes: '入库完成' })
      } else if (index === 4) {
        nodeTypes.push({ type: 'abnormal', location: '运输途中', status: 'abnormal', timestamp: '2026-05-02 18:00:00', operator: '系统', notes: '货物延迟，预计延误3天' })
      }

      nodeTypes.forEach(node => {
        insertNode.run(batchId, node.type, node.location, node.status, node.timestamp, node.operator, node.notes)
      })

      if (b.status === 'received') {
        insertInventory.run(b.product_id, batchId, b.received_quantity, 'A01-01')
        insertRecord.run(b.product_id, batchId, 'in', b.received_quantity, b.received_quantity, '入库', 1)
      }
    })
  }

  const stockTakings = db.prepare('SELECT COUNT(*) as count FROM stock_takings').get() as { count: number }
  if (stockTakings.count === 0) {
    const insert = db.prepare(`
      INSERT INTO stock_takings (product_id, batch_id, expected_quantity, actual_quantity, difference, reason, operator_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    insert.run(1, 1, 295, 290, -5, '盘点差异，已上报', 1)
    insert.run(4, 4, 390, 390, 0, '盘点无误', 1)
  }

  const suggestions = db.prepare('SELECT COUNT(*) as count FROM replenishment_suggestions').get() as { count: number }
  if (suggestions.count === 0) {
    const insert = db.prepare(`
      INSERT INTO replenishment_suggestions (product_id, suggested_quantity, reason, priority, status)
      VALUES (?, ?, ?, ?, ?)
    `)

    insert.run(2, 100, '库存低于安全库存，预计未来30天需求增长', 'high', 'pending')
    insert.run(5, 50, '库存即将耗尽，且近期无采购计划', 'high', 'pending')
    insert.run(3, 150, '库存接近安全库存线', 'medium', 'pending')
  }

  const costs = db.prepare('SELECT COUNT(*) as count FROM cost_records').get() as { count: number }
  if (costs.count === 0) {
    const insert = db.prepare(`
      INSERT INTO cost_records (batch_id, type, amount, description)
      VALUES (?, ?, ?, ?)
    `)

    insert.run(1, 'transport', 1500.00, '国际运输费用')
    insert.run(1, 'customs', 800.00, '进口关税')
    insert.run(1, 'insurance', 200.00, '货物保险')
    insert.run(4, 'transport', 2200.00, '国际运输费用')
    insert.run(4, 'customs', 1000.00, '进口关税')
  }
})
