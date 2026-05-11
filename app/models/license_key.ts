import { DateTime } from 'luxon'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Device from './device.js'

export default class LicenseKey extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare key: string

  @column()
  declare productName: string

  @column()
  declare edition: string | null

  @column()
  declare licenseType: 'permanent' | 'subscription' | 'trial'

  @column()
  declare maxDevices: number

  @column()
  declare status: 'active' | 'inactive' | 'expired' | 'revoked' | 'banned'

  @column.dateTime()
  declare expiresAt: DateTime | null

  @column()
  declare maxUses: number | null

  @column()
  declare usedCount: number

  @column()
  declare notes: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @hasMany(() => Device)
  declare devices: HasMany<typeof Device>
}
