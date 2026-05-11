import { defineConfig } from '@adonisjs/static'

export default defineConfig({
  enabled: true,
  etag: true,
  lastModified: true,
  dotfiles: 'ignore',
  cacheControl: true,
  maxAge: 0,
  immutable: false,
})
