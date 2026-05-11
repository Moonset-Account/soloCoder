export default {
  typescript: true,
  appRoot: new URL('./', import.meta.url),
  directories: {
    config: 'config',
    commands: 'app/commands',
    contracts: 'contracts',
    public: 'public',
    providers: 'providers',
    database: 'database',
    migrations: 'database/migrations',
    seeders: 'database/seeders',
    start: 'start',
    tests: 'tests',
  },
  files: {
    events: ['start/events.js'],
    routes: ['start/routes.js'],
    kernel: 'start/kernel.js',
  },
  output: 'build',
  assets: {
    driver: 'vite',
  },
  metaFiles: [
    {
      pattern: 'public/**',
      reloadServer: false,
    },
    {
      pattern: 'resources/views/**/*.edge',
      reloadServer: false,
    },
  ],
  unstable_assembler: {
    onBuildStarting: [() => import('@adonisjs/vite/build_hook')],
  },
  commands: [
    () => import('@adonisjs/core/commands'),
    () => import('@adonisjs/lucid/commands'),
  ],
  providers: [
    () => import('@adonisjs/core/providers/app_provider'),
    () => import('@adonisjs/core/providers/hash_provider'),
    () => import('@adonisjs/core/providers/repl_provider'),
    () => import('@adonisjs/core/providers/vinejs_provider'),
    () => import('@adonisjs/core/providers/edge_provider'),
    () => import('@adonisjs/session/session_provider'),
    () => import('@adonisjs/vite/vite_provider'),
    () => import('@adonisjs/shield/shield_provider'),
    () => import('@adonisjs/static/static_provider'),
    () => import('@adonisjs/lucid/database_provider'),
    () => import('@adonisjs/auth/auth_provider'),
    () => import('@adonisjs/inertia/inertia_provider'),
  ],
  tests: {
    suites: [
      {
        name: 'functional',
        files: ['tests/functional/**/*.spec(.js|.ts)'],
        timeout: 30000,
      },
    ],
    forceExit: false,
  },
}
