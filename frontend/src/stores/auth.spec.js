import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from './auth'

describe('useAuthStore', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('setSession guarda token y usuario en el store y en localStorage', () => {
    const auth = useAuthStore()

    auth.setSession('t-123', 'eneko.irigoyen')

    expect(auth.token).toBe('t-123')
    expect(auth.username).toBe('eneko.irigoyen')
    expect(localStorage.getItem('ada_token')).toBe('t-123')
  })

  it('clearSession borra el store y localStorage', () => {
    const auth = useAuthStore()
    auth.setSession('t-123', 'eneko.irigoyen')

    auth.clearSession()

    expect(auth.token).toBe('')
    expect(auth.username).toBe('')
    expect(localStorage.getItem('ada_token')).toBeNull()
  })

  it('recupera la sesión de localStorage al crearse', () => {
    localStorage.setItem('ada_token', 't-9')
    localStorage.setItem('ada_username', 'x')

    const auth = useAuthStore()

    expect(auth.token).toBe('t-9')
    expect(auth.username).toBe('x')
  })
})
