import Database from 'better-sqlite3'

const db = new Database('database.sqlite')

const users = db.prepare('SELECT id, email, password FROM users').all()
console.log('Users:', JSON.stringify(users, null, 2))

db.close()
