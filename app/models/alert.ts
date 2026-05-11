import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import User from './user.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class Alert extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare type: 'water_quality' | 'filter'

  @column()
  declare severity: 'low' | 'medium' | 'high' | 'critical'

  @column()
  declare message: string

  @column()
  declare recordId: number

  @column()
  declare status: 'open' | 'acknowledged' | 'resolved'

  @column()
  declare acknowledgedBy: number | null

  @column.dateTime()
  declare acknowledgedAt: DateTime | null

  @column()
  declare resolvedBy: number | null

  @column.dateTime()
  declare resolvedAt: DateTime | null

  @column()
  declare resolutionNotes: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User, {
    foreignKey: 'acknowledgedBy',
  })
  declare acknowledgedByUser: BelongsTo<typeof User>

  @belongsTo(() => User, {
    foreignKey: 'resolvedBy',
  })
  declare resolvedByUser: BelongsTo<typeof User>
}
