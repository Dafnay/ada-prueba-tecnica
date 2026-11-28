import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import http, { setUnauthorizedHandler } from './http'

const originalAdapter = http.defaults.adapter

function respondWith(status, data) {
  http.defaults.adapter = async (config) => {
    throw new AxiosError('error', 'ERR_BAD_RESPONSE', config, null, { status, data, headers: {}, config })
  }
}

describe('http', () => {
  let handler

  beforeEach(() => {
    localStorage.clear()
    handler = vi.fn()
    setUnauthorizedHandler(null)
  })

  afterEach(() => {
    http.defaults.adapter = originalAdapter
    setUnauthorizedHandler(null)
  })

  it('un 401 UNAUTHORIZED llama al manejador', async () => {
    setUnauthorizedHandler(handler)
    respondWith(401, { code: 'UNAUTHORIZED' })

    await expect(http.get('/api/hotels')).rejects.toBeInstanceOf(AxiosError)

    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('el 401 del login no llama al manejador', async () => {
    setUnauthorizedHandler(handler)
    respondWith(401, { code: 'AUTH_INVALID_CREDENTIALS' })

    await expect(http.post('/api/auth/login')).rejects.toBeInstanceOf(AxiosError)

    expect(handler).not.toHaveBeenCalled()
  })

  it('otros errores no llaman al manejador', async () => {
    setUnauthorizedHandler(handler)
    respondWith(500, { code: 'INTERNAL_ERROR' })
    await expect(http.get('/api/hotels')).rejects.toBeInstanceOf(AxiosError)

    http.defaults.adapter = async (config) => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config, {})
    }
    await expect(http.get('/api/hotels')).rejects.toBeInstanceOf(AxiosError)

    expect(handler).not.toHaveBeenCalled()
  })

  it('sin manejador, un 401 solo rechaza', async () => {
    respondWith(401, { code: 'UNAUTHORIZED' })

    await expect(http.get('/api/hotels')).rejects.toBeInstanceOf(AxiosError)
  })

  it('añade el token', async () => {
    localStorage.setItem('ada_token', 't')
    let authorization
    http.defaults.adapter = async (config) => {
      authorization = config.headers.Authorization
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
    }

    await http.get('/api/hotels')

    expect(authorization).toBe('Bearer t')
  })
})
