import Database from 'better-sqlite3'
import fs from 'fs'
import path from 'path'

let db: Database.Database

export default function useDatabase(): Database.Database {
  if (db) return db

  const config = useRuntimeConfig()
  const dbPath = path.resolve(config.dbPath)
  const dbDir = path.dirname(dbPath)

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  initializeTables()

  return db
}

function initializeTables() {
  const db = useDatabase()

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

    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_print_tasks_status ON print_tasks(status);
    CREATE INDEX IF NOT EXISTS idx_print_tasks_created_at ON print_tasks(created_at);
  `)
}
