import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import App from './App.vue'
import { installUnauthorizedHandler } from './auth/unauthorized'
import { createAppRouter } from './router'
import { useAuthStore } from './stores/auth'
import { AppPreset } from './theme/preset'

export function createAdaApp({ history }) {
  const app = createApp(App)
  const pinia = createPinia()
  const router = createAppRouter(history)

  app.use(pinia)
  app.use(router)
  app.use(PrimeVue, {
    theme: {
      preset: AppPreset,
      options: { darkModeSelector: false }
    }
  })
  installUnauthorizedHandler({ auth: useAuthStore(pinia), router })

  return { app, router, pinia }
}
