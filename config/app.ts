import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/core/http'

export default defineConfig({
  appKey: env.get('APP_KEY'),

  http: {
    allowMethodSpoofing: true,
    trustProxy: false,
    subdomainOffset: 2,
    generateRequestId: true,
    useAsyncLocalStorage: false,
    etag: false,
    jsonpCallbackName: 'callback',
    cookie: {
      domain: '',
      expires: '7200s',
      httpOnly: true,
      maxAge: '7200s',
      path: '/',
      sameSite: 'lax',
      secure: app.inProduction,
    },
    redirect: {
      allowedHosts: ['localhost:3333', 'localhost'],
      forwardQueryString: false,
    },
  },

  appUrl: env.get('APP_URL', 'http://localhost:3333'),

  views: {
    cache: app.inProduction,
  },

  hmr: {
    enabled: !app.inProduction,
    hotReload: true,
    liveReload: true,
  },
})
