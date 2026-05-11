import router from '@adonisjs/core/services/router'

const LicenseKeysController = () => import('#controllers/license_keys_controller')
const DevicesController = () => import('#controllers/devices_controller')
const AnomaliesController = () => import('#controllers/anomalies_controller')
const AuditLogsController = () => import('#controllers/audit_logs_controller')
const AuthController = () => import('#controllers/auth_controller')

router.get('/', async ({ response }) => {
  return response.redirect('/license-keys')
})

router.get('/login', [AuthController, 'showLogin']).as('auth.showLogin')
router.post('/login', [AuthController, 'login']).as('auth.login')
router.post('/logout', [AuthController, 'logout']).as('auth.logout')

router
  .group(() => {
    router.get('/license-keys', [LicenseKeysController, 'index']).as('license-keys.index')
    router.post('/license-keys/generate', [LicenseKeysController, 'generate']).as('license-keys.generate')
    router.post('/license-keys/import', [LicenseKeysController, 'import']).as('license-keys.import')
    router.post('/license-keys/bulk-update', [LicenseKeysController, 'bulkUpdate']).as('license-keys.bulkUpdate')
    router.put('/license-keys/:id', [LicenseKeysController, 'update']).as('license-keys.update')
    router.delete('/license-keys/:id', [LicenseKeysController, 'destroy']).as('license-keys.destroy')
    
    router.get('/devices', [DevicesController, 'index']).as('devices.index')
    router.post('/devices/:id/ban', [DevicesController, 'ban']).as('devices.ban')
    router.post('/devices/:id/unban', [DevicesController, 'unban']).as('devices.unban')
    
    router.get('/anomalies', [AnomaliesController, 'index']).as('anomalies.index')
    router.post('/anomalies/:id/resolve', [AnomaliesController, 'resolve']).as('anomalies.resolve')
    
    router.get('/audit-logs', [AuditLogsController, 'index']).as('audit-logs.index')
  })
  .middleware('silentAuth')
