import router from '@adonisjs/core/services/router'
import server from '@adonisjs/core/services/server'

server.use([
  () => import('@adonisjs/static/static_middleware'),
  () => import('@adonisjs/vite/vite_middleware'),
])

server.use([
  () => import('@adonisjs/core/bodyparser_middleware'),
  () => import('@adonisjs/session/session_middleware'),
  () => import('@adonisjs/shield/shield_middleware'),
  () => import('@adonisjs/inertia/inertia_middleware'),
])

export const middleware = router.named({
  silentAuth: () => import('#middleware/silent_auth_middleware'),
  admin: () => import('#middleware/admin_middleware'),
})
