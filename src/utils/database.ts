import Database from 'better-sqlite3';
import type { Student, Course, Attendance, AttendanceStatus, CourseType } from '../types';

const DB_PATH = process.env.DB_PATH || './music_school.db';

let db: Database.Database;

function getDB(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initializeDatabase();
    seedData();
  }
  return db;
}

function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      birthDate TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      totalClasses INTEGER NOT NULL DEFAULT 0,
      usedClasses INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      instructor TEXT NOT NULL,
      courseType TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      startTime TEXT NOT NULL,
      date TEXT NOT NULL,
      enrolledCount INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS attendances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      studentId INTEGER NOT NULL,
      courseId INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      signedInAt TEXT,
      notes TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (studentId) REFERENCES students(id),
      FOREIGN KEY (courseId) REFERENCES courses(id),
      UNIQUE(studentId, courseId)
    );

    CREATE INDEX IF NOT EXISTS idx_attendances_course ON attendances(courseId);
    CREATE INDEX IF NOT EXISTS idx_attendances_student ON attendances(studentId);
    CREATE INDEX IF NOT EXISTS idx_courses_date ON courses(date);
  `);
}

function seedData(): void {
  const studentCount = db.prepare('SELECT COUNT(*) as count FROM students').get() as { count: number };
  
  if (studentCount.count === 0) {
    const insertStudent = db.prepare(`
      INSERT INTO students (name, phone, birthDate, totalClasses, usedClasses)
      VALUES (?, ?, ?, ?, ?)
    `);

    const students = [
      ['张明', '13800138001', '2010-05-15', 48, 12],
      ['李华', '13800138002', '2009-08-20', 36, 8],
      ['王芳', '13800138003', '2012-03-10', 24, 3],
      ['刘强', '13800138004', '2008-11-25', 60, 25],
      ['陈静', '13800138005', '2011-07-08', 36, 15],
      ['赵阳', '13800138006', '2010-12-03', 48, 10],
      ['孙悦', '13800138007', '2013-01-22', 24, 2],
      ['周磊', '13800138008', '2009-04-18', 60, 30]
    ];

    for (const s of students) {
      insertStudent.run(s[0], s[1], s[2], s[3], s[4]);
    }

    const insertCourse = db.prepare(`
      INSERT INTO courses (name, instructor, courseType, capacity, startTime, date, enrolledCount)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const today = new Date();
    const courses = [
      ['钢琴初级班', '王老师', 'piano', 8, '10:00', formatDate(today), 5],
      ['吉他进阶班', '李老师', 'guitar', 6, '14:00', formatDate(today), 4],
      ['小提琴基础班', '张老师', 'violin', 6, '15:30', formatDate(today), 3],
      ['声乐课程', '陈老师', 'vocals', 8, '09:30', formatDate(addDays(today, 1)), 4],
      ['架子鼓入门', '刘老师', 'drums', 4, '16:00', formatDate(addDays(today, 1)), 2],
      ['钢琴高级班', '王老师', 'piano', 4, '11:30', formatDate(today), 3]
    ];

    for (const c of courses) {
      insertCourse.run(c[0], c[1], c[2], c[3], c[4], c[5], c[6]);
    }

    const insertAttendance = db.prepare(`
      INSERT INTO attendances (studentId, courseId, status, signedInAt)
      VALUES (?, ?, ?, ?)
    `);

    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const attendanceData = [
      [1, 1, 'scheduled', null],
      [2, 1, 'checked_in', formatDateTime(new Date())],
      [5, 1, 'absent', null],
      [6, 1, 'scheduled', null],
      [8, 1, 'scheduled', null],
      [3, 2, 'checked_in', formatDateTime(new Date())],
      [4, 2, 'checked_in', formatDateTime(new Date())],
      [1, 2, 'absent', null],
      [7, 2, 'scheduled', null],
      [2, 3, 'scheduled', null],
      [4, 3, 'scheduled', null],
      [6, 3, 'scheduled', null],
      [5, 4, 'scheduled', null],
      [7, 4, 'scheduled', null],
      [8, 4, 'scheduled', null],
      [3, 4, 'scheduled', null],
      [4, 5, 'scheduled', null],
      [1, 5, 'scheduled', null],
      [3, 6, 'scheduled', null],
      [4, 6, 'scheduled', null],
      [7, 6, 'scheduled', null]
    ];

    for (const a of attendanceData) {
      insertAttendance.run(a[0], a[1], a[2], a[3]);
    }
  }
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function formatDateTime(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function getAllStudents(): Student[] {
  return getDB().prepare('SELECT * FROM students ORDER BY name').all() as Student[];
}

export function getStudentById(id: number): Student | undefined {
  return getDB().prepare('SELECT * FROM students WHERE id = ?').get(id) as Student | undefined;
}

export function searchStudents(query: string): Student[] {
  const db = getDB();
  return db.prepare(`
    SELECT * FROM students 
    WHERE name LIKE ? OR phone LIKE ?
    ORDER BY name
  `).all(`%${query}%`, `%${query}%`) as Student[];
}

export function createStudent(data: Omit<Student, 'id' | 'createdAt' | 'usedClasses'>): number {
  const result = getDB().prepare(`
    INSERT INTO students (name, phone, birthDate, totalClasses)
    VALUES (?, ?, ?, ?)
  `).run(data.name, data.phone, data.birthDate, data.totalClasses);
  
  return result.lastInsertRowid as number;
}

export function updateStudentClasses(studentId: number, totalClasses: number): void {
  getDB().prepare(`
    UPDATE students 
    SET totalClasses = ?
    WHERE id = ?
  `).run(totalClasses, studentId);
}

export function getCoursesByDate(date: string): Course[] {
  return getDB().prepare(`
    SELECT * FROM courses 
    WHERE date = ?
    ORDER BY startTime
  `).all(date) as Course[];
}

export function getCourseById(id: number): Course | undefined {
  return getDB().prepare('SELECT * FROM courses WHERE id = ?').get(id) as Course | undefined;
}

export function createCourse(data: Omit<Course, 'id' | 'enrolledCount'>): number {
  const result = getDB().prepare(`
    INSERT INTO courses (name, instructor, courseType, capacity, startTime, date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(data.name, data.instructor, data.courseType, data.capacity, data.startTime, data.date);
  
  return result.lastInsertRowid as number;
}

export function getAttendancesByCourse(courseId: number): (Attendance & { studentName: string; studentPhone: string })[] {
  return getDB().prepare(`
    SELECT a.*, s.name as studentName, s.phone as studentPhone
    FROM attendances a
    JOIN students s ON a.studentId = s.id
    WHERE a.courseId = ?
    ORDER BY s.name
  `).all(courseId) as (Attendance & { studentName: string; studentPhone: string })[];
}

export function getAttendancesByStudent(studentId: number): (Attendance & { courseName: string; instructor: string; startTime: string; date: string })[] {
  return getDB().prepare(`
    SELECT a.*, c.name as courseName, c.instructor, c.startTime, c.date
    FROM attendances a
    JOIN courses c ON a.courseId = c.id
    WHERE a.studentId = ?
    ORDER BY c.date DESC, c.startTime DESC
  `).all(studentId) as (Attendance & { courseName: string; instructor: string; startTime: string; date: string })[];
}

export function enrollStudent(studentId: number, courseId: number): { success: boolean; message: string } {
  const db = getDB();
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as Course | undefined;
  
  if (!course) {
    return { success: false, message: '课程不存在' };
  }
  
  if (course.enrolledCount >= course.capacity) {
    return { success: false, message: '课程名额已满' };
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as Student | undefined;
  
  if (!student) {
    return { success: false, message: '学员不存在' };
  }

  if (student.totalClasses - student.usedClasses <= 0) {
    return { success: false, message: '学员剩余课时不足' };
  }

  const existing = db.prepare('SELECT * FROM attendances WHERE studentId = ? AND courseId = ?').get(studentId, courseId);
  
  if (existing) {
    return { success: false, message: '学员已报名该课程' };
  }

  const insert = db.prepare('INSERT INTO attendances (studentId, courseId, status) VALUES (?, ?, ?)');
  const updateCourse = db.prepare('UPDATE courses SET enrolledCount = enrolledCount + 1 WHERE id = ?');

  const transaction = db.transaction(() => {
    insert.run(studentId, courseId, 'scheduled');
    updateCourse.run(courseId);
  });

  transaction();

  return { success: true, message: '报名成功' };
}

export function updateAttendanceStatus(attendanceId: number, status: AttendanceStatus, notes?: string): { success: boolean; message: string } {
  const db = getDB();
  const attendance = db.prepare('SELECT * FROM attendances WHERE id = ?').get(attendanceId) as Attendance | undefined;
  
  if (!attendance) {
    return { success: false, message: '签到记录不存在' };
  }

  const oldStatus = attendance.status;
  
  if (status === 'checked_in' && oldStatus !== 'checked_in') {
    const updateStudent = db.prepare('UPDATE students SET usedClasses = usedClasses + 1 WHERE id = ?');
    updateStudent.run(attendance.studentId);
  }
  
  if (oldStatus === 'checked_in' && status !== 'checked_in') {
    const updateStudent = db.prepare('UPDATE students SET usedClasses = usedClasses - 1 WHERE id = ?');
    updateStudent.run(attendance.studentId);
  }

  const updateAttendance = db.prepare(`
    UPDATE attendances 
    SET status = ?, 
        signedInAt = CASE WHEN ? = 'checked_in' THEN datetime('now') ELSE NULL END,
        notes = ?
    WHERE id = ?
  `);

  updateAttendance.run(status, status, notes || null, attendanceId);

  return { success: true, message: '状态更新成功' };
}

export function getAttendanceStats(date: string): {
  totalCourses: number;
  totalEnrolled: number;
  checkedIn: number;
  absent: number;
  pending: number;
  byCourseType: Record<string, { total: number; checkedIn: number; absent: number }>;
} {
  const db = getDB();

  const courses = db.prepare(`
    SELECT c.*, COUNT(a.id) as enrolled
    FROM courses c
    LEFT JOIN attendances a ON c.id = a.courseId
    WHERE c.date = ?
    GROUP BY c.id
  `).all(date) as (Course & { enrolled: number })[];

  const attendanceStats = db.prepare(`
    SELECT a.status, COUNT(*) as count
    FROM attendances a
    JOIN courses c ON a.courseId = c.id
    WHERE c.date = ?
    GROUP BY a.status
  `).all(date) as { status: string; count: number }[];

  const byType = db.prepare(`
    SELECT c.courseType, a.status, COUNT(*) as count
    FROM attendances a
    JOIN courses c ON a.courseId = c.id
    WHERE c.date = ?
    GROUP BY c.courseType, a.status
  `).all(date) as { courseType: string; status: string; count: number }[];

  const stats: Record<string, { total: number; checkedIn: number; absent: number }> = {};
  
  for (const row of byType) {
    if (!stats[row.courseType]) {
      stats[row.courseType] = { total: 0, checkedIn: 0, absent: 0 };
    }
    stats[row.courseType].total += row.count;
    if (row.status === 'checked_in') {
      stats[row.courseType].checkedIn += row.count;
    }
    if (row.status === 'absent') {
      stats[row.courseType].absent += row.count;
    }
  }

  const counts: Record<string, number> = {};
  for (const s of attendanceStats) {
    counts[s.status] = s.count;
  }

  const totalEnrolled = courses.reduce((sum, c) => sum + c.enrolled, 0);

  return {
    totalCourses: courses.length,
    totalEnrolled,
    checkedIn: counts['checked_in'] || 0,
    absent: counts['absent'] || 0,
    pending: counts['scheduled'] || 0,
    byCourseType: stats
  };
}

export function cancelEnrollment(studentId: number, courseId: number): { success: boolean; message: string } {
  const db = getDB();
  const attendance = db.prepare(`
    SELECT * FROM attendances 
    WHERE studentId = ? AND courseId = ?
  `).get(studentId, courseId) as Attendance | undefined;
  
  if (!attendance) {
    return { success: false, message: '未找到报名记录' };
  }

  if (attendance.status === 'checked_in') {
    return { success: false, message: '已签到的课程无法取消' };
  }

  const deleteAttendance = db.prepare('DELETE FROM attendances WHERE id = ?');
  const updateCourse = db.prepare('UPDATE courses SET enrolledCount = enrolledCount - 1 WHERE id = ?');

  const transaction = db.transaction(() => {
    deleteAttendance.run(attendance.id);
    updateCourse.run(courseId);
  });

  transaction();

  return { success: true, message: '取消报名成功' };
}

export { getDB };
