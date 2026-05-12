import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, '../../data/study-room.db');
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS seats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      zone TEXT NOT NULL,
      has_power_socket BOOLEAN DEFAULT 1,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seat_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      check_in_time DATETIME,
      check_out_time DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (seat_id) REFERENCES seats(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS power_controls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seat_id INTEGER NOT NULL,
      reservation_id INTEGER,
      is_on BOOLEAN DEFAULT 0,
      controlled_by INTEGER,
      controlled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (seat_id) REFERENCES seats(id),
      FOREIGN KEY (reservation_id) REFERENCES reservations(id),
      FOREIGN KEY (controlled_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations(date);
    CREATE INDEX IF NOT EXISTS idx_reservations_seat ON reservations(seat_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);
  `);
}

export function seedDatabase() {
  const seatCount = db.prepare('SELECT COUNT(*) as count FROM seats').get() as { count: number };
  
  if (seatCount.count === 0) {
    const insertSeat = db.prepare(`
      INSERT INTO seats (name, zone, has_power_socket) VALUES (?, ?, ?)
    `);

    const seats = [
      ['A01', '安静区', 1],
      ['A02', '安静区', 1],
      ['A03', '安静区', 1],
      ['B01', '讨论区', 1],
      ['B02', '讨论区', 1],
      ['B03', '讨论区', 0],
      ['C01', '观景区', 1],
      ['C02', '观景区', 1],
    ];

    for (const seat of seats) {
      insertSeat.run(seat);
    }

    const insertUser = db.prepare(`
      INSERT INTO users (name, email, role) VALUES (?, ?, ?)
    `);

    insertUser.run('张三', 'zhangsan@example.com', 'user');
    insertUser.run('李四', 'lisi@example.com', 'user');
    insertUser.run('管理员', 'admin@example.com', 'admin');

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dateStr = tomorrow.toISOString().split('T')[0];

    const insertReservation = db.prepare(`
      INSERT INTO reservations (seat_id, user_id, date, start_time, end_time, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertReservation.run(1, 1, dateStr, '09:00', '12:00', 'confirmed');
    insertReservation.run(1, 1, dateStr, '14:00', '18:00', 'pending');
    insertReservation.run(2, 2, dateStr, '10:00', '14:00', 'confirmed');
  }
}

export { db };
