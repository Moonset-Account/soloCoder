import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'water_quality_records'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.dateTime('recorded_at').notNullable()
      table.decimal('ph', 5, 2).notNullable()
      table.decimal('chlorine', 5, 2).notNullable()
      table.decimal('temperature', 5, 1).notNullable()
      table.decimal('turbidity', 5, 2).notNullable()
      table.integer('operator_id').unsigned().notNullable()
      table.text('notes').nullable()
      table.boolean('is_abnormal').defaultTo(false)
      table.text('abnormal_reason').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
