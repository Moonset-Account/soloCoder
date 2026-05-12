import Database from 'better-sqlite3';
import { join } from 'path';

const DB_PATH = process.env.DB_PATH || join(process.cwd(), 'tea_warehouse.db');

let db: Database.Database;

export function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initDb() {
  const database = getDb();
  
  database.exec(`
    CREATE TABLE IF NOT EXISTS tea_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      ideal_min_humidity REAL NOT NULL DEFAULT 40,
      ideal_max_humidity REAL NOT NULL DEFAULT 65,
      shelf_life_months INTEGER NOT NULL DEFAULT 24,
      unit_cost REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS storage_locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      zone TEXT NOT NULL,
      current_humidity REAL,
      last_humidity_check TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_number TEXT NOT NULL UNIQUE,
      tea_type_id INTEGER NOT NULL REFERENCES tea_types(id),
      location_id INTEGER NOT NULL REFERENCES storage_locations(id),
      quantity INTEGER NOT NULL,
      unit TEXT NOT NULL DEFAULT '饼',
      production_date TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'normal',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS humidity_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      location_id INTEGER NOT NULL REFERENCES storage_locations(id),
      batch_id INTEGER REFERENCES batches(id),
      humidity REAL NOT NULL,
      temperature REAL,
      reading_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id INTEGER NOT NULL REFERENCES batches(id),
      location_id INTEGER NOT NULL REFERENCES storage_locations(id),
      alert_type TEXT NOT NULL,
      severity TEXT NOT NULL,
      message TEXT NOT NULL,
      humidity_value REAL NOT NULL,
      threshold REAL NOT NULL,
      acknowledged BOOLEAN NOT NULL DEFAULT 0,
      acknowledged_by TEXT,
      acknowledged_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS inventory_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id INTEGER NOT NULL REFERENCES batches(id),
      change_type TEXT NOT NULL,
      quantity_change INTEGER NOT NULL,
      previous_quantity INTEGER NOT NULL,
      new_quantity INTEGER NOT NULL,
      reason TEXT NOT NULL,
      performed_by TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS stocktakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stocktake_number TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'draft',
      started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT,
      performed_by TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS stocktake_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stocktake_id INTEGER NOT NULL REFERENCES stocktakes(id),
      batch_id INTEGER NOT NULL REFERENCES batches(id),
      expected_quantity INTEGER NOT NULL,
      actual_quantity INTEGER NOT NULL,
      difference INTEGER NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const teaTypesCount = database.prepare('SELECT COUNT(*) as count FROM tea_types').get() as { count: number };
  if (teaTypesCount.count === 0) {
    seedData();
  }

  return database;
}

function seedData() {
  const database = getDb();

  const insertTeaType = database.prepare(`
    INSERT INTO tea_types (name, category, ideal_min_humidity, ideal_max_humidity, shelf_life_months, unit_cost)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const teaTypes = [
    ['普洱生茶', '普洱茶', 40, 65, 120, 180],
    ['普洱熟茶', '普洱茶', 40, 65, 60, 150],
    ['福鼎白茶', '白茶', 45, 65, 120, 220],
    ['武夷岩茶', '乌龙茶', 40, 60, 36, 280],
    ['安溪铁观音', '乌龙茶', 40, 60, 24, 160],
    ['西湖龙井', '绿茶', 35, 55, 18, 320],
  ];

  teaTypes.forEach(tea => insertTeaType.run(...tea));

  const insertLocation = database.prepare(`
    INSERT INTO storage_locations (name, zone, current_humidity, last_humidity_check)
    VALUES (?, ?, ?, ?)
  `);

  const locations = [
    ['A区-恒温柜1', 'A区', 52, '2026-05-11 18:00:00'],
    ['A区-恒温柜2', 'A区', 58, '2026-05-11 18:00:00'],
    ['B区-阴凉架1', 'B区', 48, '2026-05-11 18:00:00'],
    ['B区-阴凉架2', 'B区', 72, '2026-05-11 18:00:00'],
    ['C区-专用窖藏', 'C区', 62, '2026-05-11 18:00:00'],
  ];

  locations.forEach(loc => insertLocation.run(...loc));

  const insertBatch = database.prepare(`
    INSERT INTO batches (batch_number, tea_type_id, location_id, quantity, production_date, expiry_date, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const batches = [
    ['BATCH-2026-001', 1, 1, 120, '2026-01-15', '2036-01-15', 'normal', '优质古树茶'],
    ['BATCH-2026-002', 2, 1, 80, '2025-06-20', '2030-06-20', 'normal', ''],
    ['BATCH-2026-003', 3, 2, 150, '2026-03-10', '2036-03-10', 'normal', '白毫银针'],
    ['BATCH-2026-004', 4, 3, 60, '2025-11-05', '2028-11-05', 'warning', '接近最佳饮用期'],
    ['BATCH-2026-005', 1, 4, 200, '2025-08-15', '2035-08-15', 'alert', '湿度超标需处理'],
    ['BATCH-2026-006', 5, 5, 100, '2026-02-28', '2028-02-28', 'normal', ''],
    ['BATCH-2026-007', 6, 3, 45, '2026-04-01', '2027-10-01', 'normal', '明前茶'],
  ];

  batches.forEach(batch => insertBatch.run(...batch));

  const insertHumidityReading = database.prepare(`
    INSERT INTO humidity_readings (location_id, batch_id, humidity, temperature, reading_time)
    VALUES (?, ?, ?, ?, ?)
  `);

  const now = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    locations.forEach((_, locIndex) => {
      const baseHumidity = [52, 58, 48, 72, 62][locIndex];
      const variation = (Math.random() - 0.5) * 10;
      insertHumidityReading.run(
        locIndex + 1,
        null,
        baseHumidity + variation,
        22 + Math.random() * 4,
        `${dateStr} ${String(Math.floor(Math.random() * 24)).padStart(2, '0')}:00:00`
      );
    });
  }

  const insertAlert = database.prepare(`
    INSERT INTO alerts (batch_id, location_id, alert_type, severity, message, humidity_value, threshold, acknowledged)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const alerts = [
    [5, 4, 'humidity_high', 'critical', 'B区-阴凉架2湿度严重超标，已达到72%，建议立即转移', 72, 65, 0],
    [5, 4, 'humidity_high', 'warning', 'B区-阴凉架2连续3天湿度超过65%阈值', 68, 65, 1],
    [4, 3, 'expiry_soon', 'warning', '武夷岩茶批次即将在6个月内达到最佳饮用期', 48, 60, 0],
    [1, 1, 'humidity_low', 'info', 'A区-恒温柜1湿度略低于理想范围下限', 39, 40, 1],
  ];

  alerts.forEach(alert => insertAlert.run(...alert));

  const insertInventoryChange = database.prepare(`
    INSERT INTO inventory_changes (batch_id, change_type, quantity_change, previous_quantity, new_quantity, reason, performed_by, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const changes = [
    [1, '入库', 120, 0, 120, '新茶入库', '张三', '首批古树茶入库'],
    [2, '入库', 80, 0, 80, '新茶入库', '张三', ''],
    [3, '入库', 150, 0, 150, '新茶入库', '李四', '春茶收购'],
    [4, '入库', 60, 0, 60, '新茶入库', '李四', ''],
    [5, '入库', 200, 0, 200, '新茶入库', '张三', ''],
    [6, '入库', 100, 0, 100, '新茶入库', '李四', ''],
    [7, '入库', 45, 0, 45, '新茶入库', '张三', '明前龙井'],
    [1, '出库', -10, 120, 110, '客户订单', '王五', 'VIP客户订单'],
    [3, '损耗', -5, 150, 145, '湿度影响变质', '系统', '受潮报废处理'],
    [5, '转移', 0, 200, 200, '位置调整', '李四', '从B区移至C区'],
  ];

  changes.forEach(change => insertInventoryChange.run(...change));

  const insertUser = database.prepare(`
    INSERT INTO users (username, role, name)
    VALUES (?, ?, ?)
  `);

  const users = [
    ['admin', 'admin', '系统管理员'],
    ['warehouse1', 'warehouse', '仓储员张三'],
    ['warehouse2', 'warehouse', '仓储员李四'],
    ['executive', 'executive', '执行人员王五'],
  ];

  users.forEach(user => insertUser.run(...user));
}


