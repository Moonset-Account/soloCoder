import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import User from './user.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class WaterQualityRecord extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column.dateTime()
  declare recordedAt: DateTime

  @column()
  declare ph: number

  @column()
  declare chlorine: number

  @column()
  declare temperature: number

  @column()
  declare turbidity: number

  @column()
  declare operatorId: number

  @column()
  declare notes: string | null

  @column()
  declare isAbnormal: boolean

  @column()
  declare abnormalReason: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User, {
    foreignKey: 'operatorId',
  })
  declare operator: BelongsTo<typeof User>
}
