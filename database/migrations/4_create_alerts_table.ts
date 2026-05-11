import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'alerts'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.enum('type', ['water_quality', 'filter']).notNullable()
      table.enum('severity', ['low', 'medium', 'high', 'critical']).notNullable()
      table.text('message').notNullable()
      table.integer('record_id').unsigned().notNullable()
      table.enum('status', ['open', 'acknowledged', 'resolved']).defaultTo('open')
      table.integer('acknowledged_by').unsigned().nullable()
      table.dateTime('acknowledged_at').nullable()
      table.integer('resolved_by').unsigned().nullable()
      table.dateTime('resolved_at').nullable()
      table.text('resolution_notes').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
