import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import App from './App.vue'
import { installUnauthorizedHandler } from './auth/unauthorized'
import { createAppRouter } from './router'
import { useAuthStore } from './stores/auth'
import { AppPreset } from './theme/preset'

// Textos de PrimeVue en español. PrimeVue los mezcla con los suyos, así que lo que no se
// traduce aquí conserva su valor por defecto.
const SPANISH_LOCALE = {
  firstDayOfWeek: 1,
  dateFormat: 'dd/mm/yy',
  dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  dayNamesMin: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
  monthNames: [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre'
  ],
  monthNamesShort: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  today: 'Hoy',
  clear: 'Borrar',
  emptyMessage: 'No hay opciones disponibles',
  emptyFilterMessage: 'No hay resultados',
  aria: {
    pageLabel: 'Página {page}',
    firstPageLabel: 'Primera página',
    lastPageLabel: 'Última página',
    nextPageLabel: 'Página siguiente',
    prevPageLabel: 'Página anterior',
    rowsPerPageLabel: 'Filas por página',
    next: 'Siguiente',
    previous: 'Anterior'
  }
}

export function createAdaApp({ history }) {
  const app = createApp(App)
  const pinia = createPinia()
  const router = createAppRouter(history)

  app.use(pinia)
  app.use(router)
  app.use(PrimeVue, {
    locale: SPANISH_LOCALE,
    theme: {
      preset: AppPreset,
      options: { darkModeSelector: false }
    }
  })
  installUnauthorizedHandler({ auth: useAuthStore(pinia), router })

  return { app, router, pinia }
}
