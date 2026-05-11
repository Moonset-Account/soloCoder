import { defineConfig } from '@adonisjs/inertia'
import type { InferSharedProps } from '@adonisjs/inertia/types'

const inertiaConfig = defineConfig({
  rootView: 'inertia_layout',
  componentPath: 'inertia/pages',
  ssr: {
    enabled: true,
    entrypoint: 'inertia/app/ssr.ts',
    pages: 'inertia/pages/**/*.tsx',
  },
})

export default inertiaConfig

declare module '@adonisjs/inertia/types' {
  export interface SharedProps extends InferSharedProps<typeof inertiaConfig> {}
}
