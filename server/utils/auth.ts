import type { User, UserRole } from '~/types'
import useDatabase from './database'

function generateToken(): string {
  return 'sess_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

function hashPassword(password: string): string {
  let hash = 0
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return 'hash_' + Math.abs(hash).toString(16)
}

function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash
}

export function createUser(username: string, password: string, name: string, role: UserRole = 'worker'): User {
  const db = useDatabase()
  const now = new Date().toISOString()
  
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
  if (existing) {
    throw new Error('用户名已存在')
  }
  
  const hashedPassword = hashPassword(password)
  
  const stmt = db.prepare(`
    INSERT INTO users (username, password, name, role, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  
  const result = stmt.run(username, hashedPassword, name, role, now, now)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as User
  
  return user
}

export function authenticateUser(username: string, password: string): { user: User; token: string } | null {
  const db = useDatabase()
  
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined
  
  if (!user || !verifyPassword(password, user.password)) {
    return null
  }
  
  const token = generateToken()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  
  db.prepare(`
    INSERT INTO user_sessions (user_id, token, created_at, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(user.id, token, now.toISOString(), expiresAt.toISOString())
  
  return { user, token }
}

export function validateSession(token: string): User | null {
  const db = useDatabase()
  
  const session = db.prepare(`
    SELECT s.*, u.* FROM user_sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token = ? AND s.expires_at > ?
  `).get(token, new Date().toISOString()) as any
  
  if (!session) {
    return null
  }
  
  return {
    id: session.id,
    username: session.username,
    password: session.password,
    name: session.name,
    role: session.role,
    createdAt: session.created_at,
    updatedAt: session.updated_at
  }
}

export function logoutSession(token: string): void {
  const db = useDatabase()
  db.prepare('DELETE FROM user_sessions WHERE token = ?').run(token)
}

export function getUserById(id: number): User | null {
  const db = useDatabase()
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined
  return user || null
}

export function getAuthUser(event: any): User | null {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }
  
  const token = authHeader.substring(7)
  return validateSession(token)
}

export function requireAuth(event: any, allowedRoles?: UserRole[]): User {
  const user = getAuthUser(event)
  
  if (!user) {
    throw createError({
      statusCode: 401,
      message: '未登录或会话已过期'
    })
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw createError({
      statusCode: 403,
      message: '没有权限执行此操作'
    })
  }
  
  return user
}

export { hashPassword }
