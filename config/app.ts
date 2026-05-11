import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { Secret } from '@adonisjs/core/helpers'
import { defineConfig } from '@adonisjs/core/http'

export default defineConfig({
  appKey: new Secret(env.get('APP_KEY')),
  http: {
    allowMethodSpoofing: true,
    useAsyncLocalStorage: false,
    etag: false,
    generateRequestId: true,
    trustProxy: app.inProduction,
  },
  views: {
    cache: app.inProduction,
  },
})
