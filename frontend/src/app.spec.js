import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { AxiosError } from 'axios'
import { setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import http, { setUnauthorizedHandler } from './api/http'
import { useAuthStore } from './stores/auth'
import { createAdaApp } from './app'

const originalAdapter = http.defaults.adapter

describe('createAdaApp', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    http.defaults.adapter = originalAdapter
    setUnauthorizedHandler(null)
  })

  it('la app registra el manejador del 401', async () => {
    const { router, pinia } = createAdaApp({ history: createMemoryHistory() })
    setActivePinia(pinia)
    useAuthStore().setSession({ token: 't', username: 'u', displayName: 'U', expiresInMs: 60000 })
    await router.push('/')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe('home')
    http.defaults.adapter = async (config) => {
      throw new AxiosError('error', 'ERR_BAD_RESPONSE', config, null, {
        status: 401,
        data: { code: 'UNAUTHORIZED' },
        headers: {},
        config
      })
    }

    await http.get('/api/hotels').catch(() => {})
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('login')
  })

  it('PrimeVue habla español y conserva sus otros textos', () => {
    const { app } = createAdaApp({ history: createMemoryHistory() })

    const locale = app.config.globalProperties.$primevue.config.locale
    expect(locale.dateFormat).toBe('dd/mm/yy')
    expect(locale.firstDayOfWeek).toBe(1)
    expect(locale.monthNames[0]).toBe('enero')
    expect(locale.dayNamesMin[1]).toBe('Lu')
    expect(locale.emptyMessage).toBe('No hay opciones disponibles')
    expect(locale.aria.nextPageLabel).toBe('Página siguiente')
    expect(locale.aria.prevPageLabel).toBe('Página anterior')
    expect(locale.aria.next).toBe('Siguiente')
    expect(locale.aria.previous).toBe('Anterior')
    // Lo que no se traduce sigue con el valor de PrimeVue, no desaparece.
    expect(locale.aria.close).toBe('Close')
  })
})
