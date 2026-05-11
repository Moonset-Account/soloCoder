import { defineConfig } from '@adonisjs/vite'

const viteConfig = defineConfig({
  assetsUrl: '/assets',
  scriptAttributes: {
    defer: true,
  },
})

export default viteConfig
