import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class AuditLog extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare action: 'create' | 'read' | 'update' | 'delete' | 'ban' | 'unban' | 'revoke' | 'activate' | 'import' | 'export' | 'resolve' | 'ignore'

  @column()
  declare targetType: string

  @column()
  declare targetId: string | null

  @column()
  declare actorName: string | null

  @column()
  declare oldValues: string | null

  @column()
  declare newValues: string | null

  @column()
  declare ipAddress: string | null

  @column()
  declare userAgent: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
