import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import LicenseKey from './license_key.js'

export default class Device extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare licenseKeyId: number

  @column()
  declare deviceId: string

  @column()
  declare deviceName: string | null

  @column()
  declare osName: string | null

  @column()
  declare osVersion: string | null

  @column()
  declare machineName: string | null

  @column()
  declare ipAddress: string | null

  @column()
  declare status: 'active' | 'banned' | 'revoked'

  @column.dateTime()
  declare lastHeartbeat: DateTime | null

  @column.dateTime()
  declare firstActivatedAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => LicenseKey)
  declare licenseKey: BelongsTo<typeof LicenseKey>
}
