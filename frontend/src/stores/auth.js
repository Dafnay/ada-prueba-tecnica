import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as authApi from '../api/auth'

const KEYS = {
  token: 'ada_token',
  username: 'ada_username',
  displayName: 'ada_display_name',
  expiresAt: 'ada_expires_at'
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(KEYS.token) || '')
  const username = ref(localStorage.getItem(KEYS.username) || '')
  const displayName = ref(localStorage.getItem(KEYS.displayName) || '')
  const expiresAt = ref(Number(localStorage.getItem(KEYS.expiresAt)) || 0)

  function setSession(session, now = Date.now()) {
    token.value = session.token
    username.value = session.username
    displayName.value = session.displayName
    expiresAt.value = now + session.expiresInMs
    localStorage.setItem(KEYS.token, token.value)
    localStorage.setItem(KEYS.username, username.value)
    localStorage.setItem(KEYS.displayName, displayName.value)
    localStorage.setItem(KEYS.expiresAt, String(expiresAt.value))
  }

  function clearSession() {
    token.value = ''
    username.value = ''
    displayName.value = ''
    expiresAt.value = 0
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key))
  }

  // Una sesión caducada no se reutiliza: se borra al cargar. Sin caducidad guardada,
  // expiresAt vale 0 y también cuenta como caducada.
  if (expiresAt.value <= Date.now()) {
    clearSession()
  }

  async function login(user, password) {
    const session = await authApi.login(user, password)
    setSession(session)
  }

  function hasValidSession(now = Date.now()) {
    return token.value !== '' && now < expiresAt.value
  }

  return {
    token,
    username,
    displayName,
    expiresAt,
    setSession,
    clearSession,
    login,
    hasValidSession
  }
})
