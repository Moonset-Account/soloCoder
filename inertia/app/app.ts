import '../css/app.css'
import { createApp, h, DefineComponent } from 'vue'
import { createInertiaApp } from '@inertiajs/vue3'
import { resolvePageComponent } from '@adonisjs/inertia/helpers'
import { route } from './routes'

const appName = import.meta.env.VITE_APP_NAME || '激活码授权管理系统'

if (typeof window !== 'undefined') {
  window.route = route
}

createInertiaApp({
  progress: { color: '#4f46e5' },
  
  title: (title) => `${title} - ${appName}`,
  
  resolve: (name) => {
    return resolvePageComponent(
      `../pages/${name}.vue`,
      import.meta.glob<DefineComponent>('../pages/**/*.vue')
    )
  },
  
  setup({ el, App, props, plugin }) {
    createApp({ render: () => h(App, props) })
      .use(plugin)
      .mount(el)
  },
})
