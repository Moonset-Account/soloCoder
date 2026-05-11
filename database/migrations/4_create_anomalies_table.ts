import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'anomalies'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('code').notNullable().unique()
      table.integer('license_key_id').unsigned().nullable().references('license_keys.id').onDelete('SET NULL')
      table.integer('device_id').unsigned().nullable().references('devices.id').onDelete('SET NULL')
      table.enum('type', ['unusual_device_count', 'rapid_activations', 'geographic_anomaly', 'tampering_attempt', 'expired_activation', 'other']).notNullable()
      table.enum('severity', ['low', 'medium', 'high', 'critical']).notNullable().defaultTo('medium')
      table.enum('status', ['open', 'investigating', 'resolved', 'ignored']).notNullable().defaultTo('open')
      table.text('description').notNullable()
      table.json('metadata').nullable()
      table.string('resolved_by').nullable()
      table.text('resolution_notes').nullable()
      table.timestamp('resolved_at').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
