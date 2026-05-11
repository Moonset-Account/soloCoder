import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string(),
  LOG_LEVEL: Env.schema.string(),
  APP_NAME: Env.schema.string.optional(),
  APP_KEY: Env.schema.string(),
  APP_URL: Env.schema.string.optional({ format: 'url' }),
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory'] as const),
  DB_CONNECTION: Env.schema.enum(['sqlite'] as const),
})
