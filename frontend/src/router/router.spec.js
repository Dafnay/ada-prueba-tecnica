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

  it('sin sesión, el login no lleva motivo', async () => {
    const route = await navigate('/')

    expect(route.name).toBe('login')
    expect(route.query.reason).toBeUndefined()
  })

  it('con la sesión caducada en memoria, el login avisa y la sesión se borra', async () => {
    const auth = useAuthStore()
    auth.setSession({ ...SESSION, expiresInMs: 1000 }, Date.now() - 5000)

    const route = await navigate('/')

    expect(route.name).toBe('login')
    expect(route.query.reason).toBe('session-expired')
    expect(auth.token).toBe('')
  })

  it('con la sesión borrada al cargar, el login avisa una sola vez', async () => {
    localStorage.setItem('ada_token', 't')
    localStorage.setItem('ada_username', 'u')
    localStorage.setItem('ada_display_name', 'U')
    localStorage.setItem('ada_expires_at', String(Date.now() - 1000))
    const router = createAppRouter(createMemoryHistory())

    await router.push('/')
    await router.isReady()
    expect(router.currentRoute.value.query.reason).toBe('session-expired')

    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.reason).toBeUndefined()
  })

  it('tras entrar y cerrar sesión, no avisa de la sesión borrada al cargar', async () => {
    // Se abre /login (pública) con una sesión caducada guardada: la guarda no usa la marca.
    localStorage.setItem('ada_token', 't')
    localStorage.setItem('ada_expires_at', String(Date.now() - 1000))
    const router = createAppRouter(createMemoryHistory())
    await router.push('/login')
    await router.isReady()
    const auth = useAuthStore()
    auth.setSession(SESSION)
    auth.clearSession()

    await router.push('/')

    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.reason).toBeUndefined()
  })

  it('con sesión, / se muestra', async () => {
    useAuthStore().setSession(SESSION)

    const route = await navigate('/')

    expect(route.name).toBe('home')
  })

  it('con sesión, /issues/7 abre el detalle de la NC 7', async () => {
    useAuthStore().setSession(SESSION)

    const route = await navigate('/issues/7')

    expect(route.name).toBe('issue-detail')
    expect(route.params.id).toBe('7')
  })
})
