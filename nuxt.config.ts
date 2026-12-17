// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxt/test-utils'
  ],

  devtools: { enabled: false },
  css: [
    '~/assets/css/main.css',
    '~/assets/css/experience.css',
    '~/assets/css/studio.css',
    '~/assets/css/studio-public.css',
    '~/assets/css/studio-learning.css',
    '~/assets/css/studio-flows.css',
    '~/assets/css/studio-path.css',
    '~/assets/css/studio-lessons.css',
    '~/assets/css/studio-signup.css',
    '~/assets/css/studio-workspace.css',
    '~/assets/css/theme.css'
  ],
  colorMode: { preference: 'light', fallback: 'light' },

  routeRules: {
    '/': { prerender: true }
  },

  // Required so `useRequestHeaders()` keeps resolving the current request
  // when called from inside the async link chain of `@trpc/client`'s
  // `httpBatchLink` (its batching defers the actual fetch to a microtask,
  // which drops Nuxt's request context without this flag) — needed to
  // forward the Better Auth session cookie to protected tRPC procedures
  // during SSR (see `app/utils/trpc.ts`).
  experimental: {
    asyncContext: true
  },

  compatibilityDate: '2026-06-30',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },
  icon: {
    serverBundle: { collections: ['lucide'] }
  }
})
