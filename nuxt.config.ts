export default defineNuxtConfig({
  devtools: { enabled: true },
  modules: ['@nuxtjs/tailwindcss', '@pinia/nuxt'],
  runtimeConfig: {
    dbPath: './data/database.db',
    sessionSecret: 'orchard-session-secret-2026',
    public: {
      appName: '果园产地直发称重贴标一体化工具'
    }
  },
  app: {
    head: {
      title: '果园产地直发称重贴标一体化工具',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ]
    }
  },
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2024-11-01'
})
