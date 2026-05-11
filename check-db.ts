import Database from 'better-sqlite3'

const db1 = new Database('db.sqlite3')
const db2 = new Database('database.sqlite3')

console.log('db.sqlite3 tables:', db1.prepare("SELECT name FROM sqlite_master WHERE type='table'").all())
console.log('database.sqlite3 tables:', db2.prepare("SELECT name FROM sqlite_master WHERE type='table'").all())

const users = db2.prepare('SELECT id, email FROM users').all()
console.log('database.sqlite3 users:', users)

db1.close()
db2.close()
