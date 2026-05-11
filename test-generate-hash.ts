import 'reflect-metadata'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'

const scrypt = new Scrypt({
  cost: 16384,
  blockSize: 8,
  parallelization: 1,
  saltSize: 16,
  keyLength: 64,
  maxMemory: 32 * 1024 * 1024,
})

async function test() {
  const hash = await scrypt.make('admin123')
  console.log('AdonisJS generated hash:', hash)
  console.log('')
  
  const isValid = await scrypt.verify(hash, 'admin123')
  console.log('Verify result:', isValid)
}

test().catch(console.error)
