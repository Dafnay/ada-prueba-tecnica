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
})
