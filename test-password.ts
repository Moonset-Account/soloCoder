import 'reflect-metadata'
import Database from 'better-sqlite3'
import crypto from 'node:crypto'

const db = new Database('database.sqlite')

const users = db.prepare('SELECT email, password FROM users').all()

function verifyPassword(password: string, hashedValue: string): boolean {
  try {
    const parts = hashedValue.split('$')
    if (parts.length !== 5 || parts[1] !== 'scrypt') {
      return false
    }

    const salt = Buffer.from(parts[3], 'base64')
    const storedHash = Buffer.from(parts[4], 'base64')

    const computedHash = crypto.scryptSync(password, salt, 64, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 33554432,
    })

    return storedHash.equals(computedHash)
  } catch {
    return false
  }
}

for (const user of users) {
  const passwords = {
    'admin@example.com': 'admin123',
    'reviewer@example.com': 'reviewer123',
    'operator@example.com': 'operator123',
  }
  const password = passwords[user.email as keyof typeof passwords]
  const result = verifyPassword(password, user.password)
  console.log(`Email: ${user.email}, Password: ${password}, Verified: ${result}`)
}

db.close()
