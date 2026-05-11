import 'reflect-metadata'
import Database from 'better-sqlite3'
import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'

const db = new Database('database.sqlite')
const users = db.prepare('SELECT email, password FROM users').all()

const scrypt = new Scrypt({
  cost: 16384,
  blockSize: 8,
  parallelization: 1,
  saltSize: 16,
  keyLength: 64,
  maxMemory: 32 * 1024 * 1024,
})

const passwords: Record<string, string> = {
  'admin@example.com': 'admin123',
  'reviewer@example.com': 'reviewer123',
  'operator@example.com': 'operator123',
}

async function test() {
  for (const user of users) {
    const password = passwords[user.email as string]
    const isValid = await scrypt.verify(user.password, password)
    const isHashValid = scrypt.isValidHash(user.password)
    console.log(`Email: ${user.email}`)
    console.log(`  Is hash valid: ${isHashValid}`)
    console.log(`  Is password valid: ${isValid}`)
    console.log('')
  }
}

test().catch(console.error)

db.close()
