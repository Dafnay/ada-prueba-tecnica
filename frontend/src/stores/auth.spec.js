import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from './auth'
import * as authApi from '../api/auth'

vi.mock('../api/auth')

const SESSION = {
  token: 't-1',
  username: 'eneko.irigoyen',
  displayName: 'Eneko Irigoyen',
  expiresInMs: 1000
}

describe('useAuthStore', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('setSession guarda la sesión con su caducidad', () => {
    const auth = useAuthStore()

    auth.setSession(SESSION, 5000)

    expect(auth.expiresAt).toBe(6000)
    expect(localStorage.getItem('ada_expires_at')).toBe('6000')
    expect(auth.displayName).toBe('Eneko Irigoyen')
    expect(localStorage.getItem('ada_display_name')).toBe('Eneko Irigoyen')
    expect(auth.token).toBe('t-1')
    expect(localStorage.getItem('ada_token')).toBe('t-1')
    expect(localStorage.getItem('ada_username')).toBe('eneko.irigoyen')
  })

  it('clearSession borra las cuatro claves', () => {
    const auth = useAuthStore()
    auth.setSession(SESSION, 5000)

    auth.clearSession()

    expect(auth.token).toBe('')
    expect(auth.username).toBe('')
    expect(auth.displayName).toBe('')
    expect(auth.expiresAt).toBe(0)
    for (const key of ['ada_token', 'ada_username', 'ada_display_name', 'ada_expires_at']) {
      expect(localStorage.getItem(key)).toBeNull()
    }
  })

  it('recupera la sesión de localStorage al crearse', () => {
    const future = String(Date.now() + 60000)
    localStorage.setItem('ada_token', 't-9')
    localStorage.setItem('ada_username', 'x')
    localStorage.setItem('ada_display_name', 'Equis')
    localStorage.setItem('ada_expires_at', future)

    const auth = useAuthStore()

    expect(auth.token).toBe('t-9')
    expect(auth.username).toBe('x')
    expect(auth.displayName).toBe('Equis')
    expect(auth.expiresAt).toBe(Number(future))
  })

  it('descarta una sesión caducada al crearse', () => {
    localStorage.setItem('ada_token', 't-9')
    localStorage.setItem('ada_username', 'x')
    localStorage.setItem('ada_display_name', 'Equis')
    localStorage.setItem('ada_expires_at', String(Date.now() - 1000))

    const auth = useAuthStore()

    expect(auth.token).toBe('')
    for (const key of ['ada_token', 'ada_username', 'ada_display_name', 'ada_expires_at']) {
      expect(localStorage.getItem(key)).toBeNull()
    }
  })

  it('descarta una sesión sin caducidad', () => {
    localStorage.setItem('ada_token', 't-9')
    localStorage.setItem('ada_username', 'x')

    const auth = useAuthStore()

    expect(auth.token).toBe('')
    expect(localStorage.getItem('ada_token')).toBeNull()
    expect(localStorage.getItem('ada_username')).toBeNull()
  })

  it('expiredOnLoad marca que al crearse borró una sesión con token', () => {
    localStorage.setItem('ada_token', 't-9')
    localStorage.setItem('ada_expires_at', String(Date.now() - 1000))

    const auth = useAuthStore()

    expect(auth.expiredOnLoad).toBe(true)
    expect(auth.consumeExpiredOnLoad()).toBe(true)
    expect(auth.consumeExpiredOnLoad()).toBe(false)
  })

  it('entrar apaga la marca de la sesión borrada al cargar', () => {
    localStorage.setItem('ada_token', 't-9')
    localStorage.setItem('ada_expires_at', String(Date.now() - 1000))
    const auth = useAuthStore()

    auth.setSession({ token: 't', username: 'u', displayName: 'U', expiresInMs: 60000 })

    expect(auth.expiredOnLoad).toBe(false)
    expect(auth.consumeExpiredOnLoad()).toBe(false)
  })

  it('expiredOnLoad es false si no había sesión', () => {
    const auth = useAuthStore()

    expect(auth.expiredOnLoad).toBe(false)
    expect(auth.consumeExpiredOnLoad()).toBe(false)
  })

  it('login guarda la sesión que devuelve la API', async () => {
    authApi.login.mockResolvedValue({
      token: 't',
      username: 'u',
      displayName: 'U',
      expiresInMs: 60000
    })
    const auth = useAuthStore()

    await auth.login('u', 'p')

    expect(authApi.login).toHaveBeenCalledWith('u', 'p')
    expect(auth.hasValidSession()).toBe(true)
    expect(auth.displayName).toBe('U')
  })

  it('hasValidSession es false sin token aunque la caducidad sea futura', () => {
    const auth = useAuthStore()
    auth.setSession({ ...SESSION, token: '' }, 5000)

    expect(auth.hasValidSession(5500)).toBe(false)
  })

  it('hasValidSession compara con el instante dado', () => {
    const auth = useAuthStore()
    auth.setSession(SESSION, 5000)

    expect(auth.hasValidSession(5999)).toBe(true)
    expect(auth.hasValidSession(6000)).toBe(false)
  })
})
