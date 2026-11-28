import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { AxiosError } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import http, { setUnauthorizedHandler } from '../api/http'
import { useAuthStore } from '../stores/auth'
import { installUnauthorizedHandler } from './unauthorized'

const Empty = { template: '<div />' }
const originalAdapter = http.defaults.adapter

describe('installUnauthorizedHandler', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    http.defaults.adapter = originalAdapter
    setUnauthorizedHandler(null)
  })

  it('un 401 UNAUTHORIZED borra la sesión y lleva al login con redirect', async () => {
    const auth = useAuthStore()
    auth.setSession({ token: 't', username: 'u', displayName: 'U', expiresInMs: 60000 })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'home', component: Empty },
        { path: '/login', name: 'login', component: Empty }
      ]
    })
    await router.push('/')
    await router.isReady()
    installUnauthorizedHandler({ auth, router })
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

    expect(auth.hasValidSession()).toBe(false)
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/')
    expect(router.currentRoute.value.query.reason).toBe('session-expired')
  })
})
