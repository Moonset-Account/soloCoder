import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const dbPath = path.join(process.cwd(), 'data', 'address-cleaner.db')
const dataDir = path.join(process.cwd(), 'data')

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

const initTables = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tracking_number TEXT UNIQUE,
      order_number TEXT,
      original_address TEXT,
      cleaned_address TEXT,
      recipient_name TEXT,
      phone TEXT,
      country TEXT,
      province TEXT,
      city TEXT,
      district TEXT,
      street TEXT,
      zip_code TEXT,
      status TEXT DEFAULT 'pending',
      confidence_score REAL,
      has_exception BOOLEAN DEFAULT 0,
      exception_type TEXT,
      exception_note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      processed_by TEXT,
      verified_by TEXT,
      verified_at DATETIME
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER,
      action TEXT,
      field_changed TEXT,
      old_value TEXT,
      new_value TEXT,
      operator TEXT,
      operator_role TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id)
    );

    CREATE TABLE IF NOT EXISTS print_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER UNIQUE,
      status TEXT DEFAULT 'pending',
      print_count INTEGER DEFAULT 0,
      last_printed_at DATETIME,
      printed_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id)
    );

    CREATE TABLE IF NOT EXISTS reprint_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER,
      reason TEXT,
      printed_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id)
    );

    CREATE TABLE IF NOT EXISTS logistics_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER,
      node_type TEXT,
      node_name TEXT,
      location TEXT,
      operator TEXT,
      happened_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT,
      role TEXT,
      full_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
    CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_number);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_shipment ON audit_logs(shipment_id);
    CREATE INDEX IF NOT EXISTS idx_logistics_shipment ON logistics_nodes(shipment_id);
  `)

  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get()
  if (userCount.count === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (username, password, role, full_name)
      VALUES (?, ?, ?, ?)
    `)
    insertUser.run('admin', 'admin123', 'admin', '系统管理员')
    insertUser.run('operator', 'operator123', 'operator', '处理人员小王')
    insertUser.run('reviewer', 'reviewer123', 'reviewer', '审核人员小李')
  }
}

initTables()

export default db
