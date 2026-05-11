import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import User from './user.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class FilterRecord extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare filterNumber: number

  @column.dateTime()
  declare lastReplacedAt: DateTime

  @column()
  declare lifeHours: number

  @column()
  declare currentHours: number

  @column()
  declare needsReplacement: boolean

  @column()
  declare operatorId: number

  @column()
  declare notes: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User, {
    foreignKey: 'operatorId',
  })
  declare operator: BelongsTo<typeof User>
}
