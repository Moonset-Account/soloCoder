import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'license_keys'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('key', 32).notNullable().unique()
      table.string('product_name').notNullable()
      table.string('edition').nullable()
      table.enum('license_type', ['permanent', 'subscription', 'trial']).notNullable().defaultTo('permanent')
      table.integer('max_devices').notNullable().defaultTo(1)
      table.enum('status', ['active', 'inactive', 'expired', 'revoked', 'banned']).notNullable().defaultTo('active')
      table.timestamp('expires_at').nullable()
      table.integer('max_uses').nullable()
      table.integer('used_count').notNullable().defaultTo(0)
      table.text('notes').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
