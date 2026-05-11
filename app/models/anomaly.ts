import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class Anomaly extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare code: string

  @column()
  declare licenseKeyId: number | null

  @column()
  declare deviceId: number | null

  @column()
  declare type: 'unusual_device_count' | 'rapid_activations' | 'geographic_anomaly' | 'tampering_attempt' | 'expired_activation' | 'other'

  @column()
  declare severity: 'low' | 'medium' | 'high' | 'critical'

  @column()
  declare status: 'open' | 'investigating' | 'resolved' | 'ignored'

  @column()
  declare description: string

  @column()
  declare metadata: Record<string, any> | null

  @column()
  declare resolvedBy: string | null

  @column()
  declare resolutionNotes: string | null

  @column.dateTime()
  declare resolvedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
