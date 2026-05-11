import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'devices'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('license_key_id').unsigned().notNullable().references('license_keys.id').onDelete('CASCADE')
      table.string('device_id').notNullable()
      table.string('device_name').nullable()
      table.string('os_name').nullable()
      table.string('os_version').nullable()
      table.string('machine_name').nullable()
      table.string('ip_address').nullable()
      table.enum('status', ['active', 'banned', 'revoked']).notNullable().defaultTo('active')
      table.timestamp('last_heartbeat').nullable()
      table.timestamp('first_activated_at').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      
      table.unique(['license_key_id', 'device_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
