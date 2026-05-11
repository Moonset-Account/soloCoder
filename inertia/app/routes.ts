const routes: Record<string, (params?: Record<string, any>) => string> = {
  'auth.login': () => '/login',
  'auth.logout': () => '/logout',
  'auth.showLogin': () => '/login',
  
  'license-keys.index': (params) => buildUrl('/license-keys', params),
  'license-keys.generate': () => '/license-keys/generate',
  'license-keys.import': () => '/license-keys/import',
  'license-keys.bulkUpdate': () => '/license-keys/bulk-update',
  'license-keys.update': (params) => `/license-keys/${params?.id}`,
  'license-keys.destroy': (params) => `/license-keys/${params?.id}`,
  
  'devices.index': (params) => buildUrl('/devices', params),
  'devices.ban': (params) => `/devices/${params?.id}/ban`,
  'devices.unban': (params) => `/devices/${params?.id}/unban`,
  
  'anomalies.index': (params) => buildUrl('/anomalies', params),
  'anomalies.resolve': (params) => `/anomalies/${params?.id}/resolve`,
  
  'audit-logs.index': (params) => buildUrl('/audit-logs', params),
}

function buildUrl(base: string, params?: Record<string, any>): string {
  if (!params || Object.keys(params).length === 0) {
    return base
  }
  
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value))
    }
  }
  
  const queryString = searchParams.toString()
  return queryString ? `${base}?${queryString}` : base
}

export function route(name: string, params?: Record<string, any>): string {
  const routeFn = routes[name]
  if (!routeFn) {
    console.warn(`Route not found: ${name}`)
    return '#'
  }
  return routeFn(params)
}

declare global {
  interface Window {
    route: typeof route
  }
}
