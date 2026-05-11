import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'audit_logs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.enum('action', ['create', 'read', 'update', 'delete', 'ban', 'unban', 'revoke', 'activate', 'import', 'export', 'resolve', 'ignore']).notNullable()
      table.string('target_type').notNullable()
      table.string('target_id').nullable()
      table.string('actor_name').nullable()
      table.text('old_values').nullable()
      table.text('new_values').nullable()
      table.text('ip_address').nullable()
      table.text('user_agent').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      
      table.index(['target_type', 'target_id'])
      table.index(['created_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
