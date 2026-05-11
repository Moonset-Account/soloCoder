import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../../../data/car_wash.db');

let db: Database.Database | null = null;

export function getDB(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function closeDB() {
  if (db) {
    db.close();
    db = null;
  }
}

export function initializeDatabase() {
  const database = getDB();

  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'worker')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      license_plate TEXT NOT NULL,
      card_type TEXT NOT NULL,
      total_uses INTEGER NOT NULL DEFAULT 0,
      remaining_uses INTEGER NOT NULL DEFAULT 0,
      expire_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS workstations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'idle' CHECK(status IN ('idle', 'busy', 'maintenance')),
      current_task_id INTEGER,
      FOREIGN KEY (current_task_id) REFERENCES tasks(id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      card_type TEXT NOT NULL,
      service_type TEXT NOT NULL,
      license_plate TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 0,
      queue_order INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'queued', 'in_progress', 'completed', 'cancelled')),
      workstation_id INTEGER,
      assigned_worker_id INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME,
      cancelled_at DATETIME,
      estimated_duration INTEGER NOT NULL DEFAULT 30,
      FOREIGN KEY (member_id) REFERENCES members(id),
      FOREIGN KEY (workstation_id) REFERENCES workstations(id),
      FOREIGN KEY (assigned_worker_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      license_plate TEXT NOT NULL,
      card_type TEXT NOT NULL,
      service_type TEXT NOT NULL,
      verified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT NOT NULL DEFAULT 'success' CHECK(status IN ('success', 'failed', 'refunded')),
      notes TEXT,
      FOREIGN KEY (task_id) REFERENCES tasks(id),
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS task_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      from_status TEXT,
      to_status TEXT NOT NULL,
      user_id INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
    CREATE INDEX IF NOT EXISTS idx_verifications_date ON verifications(verified_at);
    CREATE INDEX IF NOT EXISTS idx_verifications_member ON verifications(member_id);
  `);

  const usersCount = database.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (usersCount.count === 0) {
    const insertUser = database.prepare(`
      INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)
    `);
    
    insertUser.run('admin', 'admin123', '张管理员', 'admin');
    insertUser.run('worker1', 'worker123', '李师傅', 'worker');
    insertUser.run('worker2', 'worker123', '王师傅', 'worker');
  }

  const workstationsCount = database.prepare('SELECT COUNT(*) as count FROM workstations').get() as { count: number };
  if (workstationsCount.count === 0) {
    const insertStation = database.prepare(`
      INSERT INTO workstations (name, type, status) VALUES (?, ?, ?)
    `);
    
    insertStation.run('工位1', '精洗', 'idle');
    insertStation.run('工位2', '精洗', 'idle');
    insertStation.run('工位3', '普洗', 'idle');
    insertStation.run('工位4', '普洗', 'idle');
    insertStation.run('工位5', '打蜡', 'idle');
  }

  const membersCount = database.prepare('SELECT COUNT(*) as count FROM members').get() as { count: number };
  if (membersCount.count === 0) {
    const insertMember = database.prepare(`
      INSERT INTO members (name, phone, license_plate, card_type, total_uses, remaining_uses, expire_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const now = new Date();
    const expireDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()).toISOString();
    
    insertMember.run('张三', '13800138001', '京A12345', '月卡', 10, 10, expireDate);
    insertMember.run('李四', '13800138002', '京B67890', '季卡', 30, 30, expireDate);
    insertMember.run('王五', '13800138003', '京C11111', '年卡', 100, 100, expireDate);
    insertMember.run('赵六', '13800138004', '京D22222', '月卡', 10, 5, expireDate);
    insertMember.run('钱七', '13800138005', '京E33333', '次卡', 5, 3, expireDate);
  }

  const tasksCount = database.prepare('SELECT COUNT(*) as count FROM tasks').get() as { count: number };
  if (tasksCount.count === 0) {
    const insertTask = database.prepare(`
      INSERT INTO tasks (member_id, card_type, service_type, license_plate, priority, queue_order, status, notes, estimated_duration)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    insertTask.run(1, '月卡', '精洗', '京A12345', 1, 1, 'queued', 'VIP客户，优先服务', 30);
    insertTask.run(2, '季卡', '普洗', '京B67890', 0, 2, 'queued', '', 15);
    insertTask.run(3, '年卡', '精洗+打蜡', '京C11111', 2, 0, 'pending', '需要内部清洁', 60);
    insertTask.run(4, '月卡', '普洗', '京D22222', 0, 3, 'queued', '', 15);
    insertTask.run(1, '月卡', '精洗', '京A12345', 0, 0, 'completed', '', 30);
    insertTask.run(2, '季卡', '普洗', '京B67890', 0, 0, 'completed', '', 15);
  }

  console.log('数据库初始化完成');
}

export default initializeDatabase;
