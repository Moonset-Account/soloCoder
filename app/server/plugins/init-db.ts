import { db } from '~/server/utils/db'

export default defineNitroPlugin(async () => {
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        address TEXT,
        type TEXT DEFAULT 'individual',
        credit_limit REAL DEFAULT 0,
        balance REAL DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS waste_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        unit TEXT NOT NULL DEFAULT 'kg',
        unit_price REAL NOT NULL DEFAULT 0,
        conversion_factor REAL DEFAULT 1,
        description TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS weighings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        weighing_no TEXT UNIQUE NOT NULL,
        customer_id INTEGER REFERENCES customers(id),
        waste_type_id INTEGER REFERENCES waste_types(id),
        gross_weight REAL NOT NULL,
        tare_weight REAL NOT NULL,
        net_weight REAL NOT NULL,
        unit_price REAL NOT NULL,
        total_amount REAL NOT NULL,
        is_locked INTEGER DEFAULT 0,
        locked_at TEXT,
        locked_by TEXT,
        status TEXT DEFAULT 'pending',
        operator TEXT,
        remarks TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_no TEXT UNIQUE NOT NULL,
        weighing_id INTEGER REFERENCES weighings(id),
        customer_id INTEGER REFERENCES customers(id),
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        payment_method TEXT,
        is_verified INTEGER DEFAULT 0,
        verified_at TEXT,
        verified_by TEXT,
        is_written_off INTEGER DEFAULT 0,
        written_off_at TEXT,
        written_off_by TEXT,
        status TEXT DEFAULT 'pending',
        operator TEXT,
        remarks TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS price_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        waste_type_id INTEGER REFERENCES waste_types(id),
        old_price REAL NOT NULL,
        new_price REAL NOT NULL,
        changed_by TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS exceptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        related_id INTEGER,
        message TEXT NOT NULL,
        level TEXT DEFAULT 'warning',
        is_resolved INTEGER DEFAULT 0,
        resolved_at TEXT,
        resolved_by TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `)

    const wasteCount = db.prepare('SELECT COUNT(*) as count FROM waste_types').get() as { count: number }
    if (wasteCount.count === 0) {
      const insertWasteType = db.prepare(`
        INSERT INTO waste_types (code, name, category, unit, unit_price, conversion_factor, description)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)

      const wasteTypes = [
        ['FE001', '废铁-轻薄料', '黑色金属', 'kg', 1.2, 1, '轻薄废铁料'],
        ['FE002', '废铁-重料', '黑色金属', 'kg', 1.8, 1, '厚重废铁料'],
        ['FE003', '废钢铁', '黑色金属', 'kg', 2.1, 1, '混合废钢铁'],
        ['AL001', '铝合金-型材', '有色金属', 'kg', 8.5, 1, '铝合金型材'],
        ['AL002', '铝合金-易拉罐', '有色金属', 'kg', 6.2, 1, '易拉罐铝'],
        ['CU001', '紫铜', '有色金属', 'kg', 28.0, 1, '纯紫铜'],
        ['CU002', '黄铜', '有色金属', 'kg', 18.0, 1, '黄铜废料'],
        ['PA001', '废纸-黄板', '废纸', 'kg', 0.8, 1, '黄板纸'],
        ['PA002', '废纸-报纸', '废纸', 'kg', 1.1, 1, '旧报纸'],
        ['PL001', '塑料-PET', '塑料', 'kg', 2.5, 1, 'PET塑料瓶'],
        ['GL001', '玻璃-白玻', '玻璃', 'kg', 0.3, 1, '白色玻璃'],
        ['BA001', '废纸箱', '包装', 'kg', 0.6, 1, '废纸箱'],
      ]

      for (const wt of wasteTypes) {
        insertWasteType.run(wt[0], wt[1], wt[2], wt[3], wt[4], wt[5], wt[6])
      }

      const insertCustomer = db.prepare(`
        INSERT INTO customers (name, phone, address, type, credit_limit, balance)
        VALUES (?, ?, ?, ?, ?, ?)
      `)

      const customers = [
        ['张三废品站', '13800138001', '北京市朝阳区', 'business', 50000, 12500],
        ['李四', '13800138002', '北京市海淀区', 'individual', 0, 0],
        ['王五回收', '13800138003', '北京市丰台区', 'business', 30000, 8200],
        ['赵六', '13800138004', '北京市通州区', 'individual', 0, 560],
        ['回收大王公司', '13800138005', '北京市大兴区', 'business', 100000, 25800],
      ]

      for (const c of customers) {
        insertCustomer.run(c[0], c[1], c[2], c[3], c[4], c[5])
      }

      const insertWeighing = db.prepare(`
        INSERT INTO weighings (weighing_no, customer_id, waste_type_id, gross_weight, tare_weight, net_weight, unit_price, total_amount, is_locked, status, operator, remarks)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)

      const insertTransaction = db.prepare(`
        INSERT INTO transactions (transaction_no, weighing_id, customer_id, type, amount, payment_method, is_verified, is_written_off, status, operator, remarks)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)

      const now = new Date()
      for (let i = 0; i < 50; i++) {
        const date = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000)
        const dateStr = date.toISOString().split('T')[0]
        const weighingNo = `W${dateStr.replace(/-/g, '')}${String(i + 1).padStart(4, '0')}`
        const customerId = Math.floor(Math.random() * 5) + 1
        const wasteTypeId = Math.floor(Math.random() * 12) + 1
        const grossWeight = 100 + Math.random() * 2000
        const tareWeight = 10 + Math.random() * 100
        const netWeight = grossWeight - tareWeight
        const unitPrice = 0.5 + Math.random() * 30
        const totalAmount = netWeight * unitPrice
        const isLocked = Math.random() > 0.3 ? 1 : 0
        const status = isLocked ? (Math.random() > 0.2 ? 'completed' : 'confirmed') : 'pending'

        insertWeighing.run(
          weighingNo, customerId, wasteTypeId,
          grossWeight.toFixed(2), tareWeight.toFixed(2), netWeight.toFixed(2),
          unitPrice.toFixed(2), totalAmount.toFixed(2),
          isLocked, status, 'admin', i % 5 === 0 ? '备注信息' : ''
        )

        if (isLocked) {
          const transNo = `T${dateStr.replace(/-/g, '')}${String(i + 1).padStart(4, '0')}`
          const isVerified = Math.random() > 0.3 ? 1 : 0
          const isWrittenOff = isVerified && Math.random() > 0.5 ? 1 : 0
          const transStatus = isWrittenOff ? 'written_off' : (isVerified ? 'verified' : 'pending')

          insertTransaction.run(
            transNo, i + 1, customerId, 'income', totalAmount.toFixed(2),
            Math.random() > 0.5 ? 'cash' : 'transfer',
            isVerified, isWrittenOff, transStatus, 'admin', ''
          )
        }
      }

      const insertException = db.prepare(`
        INSERT INTO exceptions (type, related_id, message, level, is_resolved)
        VALUES (?, ?, ?, ?, ?)
      `)

      const exceptions = [
        ['price_anomaly', 1, '废铁价格波动超过15%，请确认价格合理性', 'warning', 0],
        ['weight_anomaly', 5, '净重与毛重比例异常(小于50%)，请复核', 'danger', 0],
        ['amount_mismatch', 10, '交易金额与称重金额不一致', 'danger', 1],
        ['customer_credit', 1, '客户张三废品站已达信用额度90%', 'warning', 0],
        ['unverified_count', null, '有12笔交易待确认', 'info', 0],
      ]

      for (const e of exceptions) {
        insertException.run(e[0], e[1], e[2], e[3], e[4])
      }
    }

    console.log('数据库初始化完成')
  } catch (error) {
    console.error('数据库初始化失败:', error)
  }
})
