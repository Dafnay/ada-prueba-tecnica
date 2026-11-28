import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from './index'
import { useAuthStore } from '../stores/auth'

const SESSION = {
  token: 't',
  username: 'eneko.irigoyen',
  displayName: 'Eneko Irigoyen',
  expiresInMs: 60000
}

async function navigate(path) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  await router.isReady()
  return router.currentRoute.value
}

describe('guardas del router', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('sin sesión, / lleva al login con redirect', async () => {
    const route = await navigate('/')

    expect(route.name).toBe('login')
    expect(route.query.redirect).toBe('/')
  })

  it('con sesión, /login lleva al inicio', async () => {
    useAuthStore().setSession(SESSION)

    const route = await navigate('/login')

    expect(route.name).toBe('home')
  })

  it('con sesión caducada en memoria, / lleva al login', async () => {
    useAuthStore().setSession({ ...SESSION, expiresInMs: 1000 }, Date.now() - 5000)

    const route = await navigate('/')

    expect(route.name).toBe('login')
  })

  it('con sesión, / se muestra', async () => {
    useAuthStore().setSession(SESSION)

    const route = await navigate('/')

    expect(route.name).toBe('home')
  })
})
