/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'
import { middleware } from './kernel.js'

router.on('/').renderInertia('home', { version: 6 })

router
  .group(() => {
    router.get('/', async ({ response }) => {
      return response.redirect().toRoute('records.index')
    })
    
    router.get('/records', [() => import('#controllers/records_controller'), 'index']).as('records.index')
    router.post('/records', [() => import('#controllers/records_controller'), 'store']).as('records.store')
    router.get('/records/create', [() => import('#controllers/records_controller'), 'create']).as('records.create')
    router.get('/records/:id', [() => import('#controllers/records_controller'), 'show']).as('records.show')
    
    router.get('/filters', [() => import('#controllers/filters_controller'), 'index']).as('filters.index')
    router.post('/filters', [() => import('#controllers/filters_controller'), 'store']).as('filters.store')
    
    router.get('/analytics', [() => import('#controllers/analytics_controller'), 'index']).as('analytics.index')
    
    router.get('/alerts', [() => import('#controllers/alerts_controller'), 'index']).as('alerts.index')
    router.post('/alerts/:id/acknowledge', [() => import('#controllers/alerts_controller'), 'acknowledge']).as('alerts.acknowledge')
    router.post('/alerts/:id/resolve', [() => import('#controllers/alerts_controller'), 'resolve']).as('alerts.resolve')
    
    router.get('/dashboard', [() => import('#controllers/dashboard_controller'), 'index']).as('dashboard.index')
  })
  .middleware(middleware.silentAuth())
