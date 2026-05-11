import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'filter_records'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('filter_number').notNullable()
      table.dateTime('last_replaced_at').notNullable()
      table.integer('life_hours').notNullable()
      table.integer('current_hours').notNullable()
      table.boolean('needs_replacement').defaultTo(false)
      table.integer('operator_id').unsigned().notNullable()
      table.text('notes').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
