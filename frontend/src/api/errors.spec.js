import { describe, expect, it } from 'vitest'
import { getErrorMessage } from './errors'

const CONNECTION = 'No se puede conectar con el servidor. Inténtalo de nuevo en unos minutos.'
const GENERIC = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.'

describe('getErrorMessage', () => {
  it('un error de red da el mensaje de conexión', () => {
    expect(getErrorMessage({ code: 'ERR_NETWORK' })).toBe(CONNECTION)
  })

  it('el timeout da el mensaje de conexión', () => {
    expect(getErrorMessage({ code: 'ECONNABORTED' })).toBe(CONNECTION)
  })

  it('un 500 sin código (el proxy de Vite con la API caída) da el mensaje de conexión', () => {
    expect(getErrorMessage({ response: { status: 500, data: '' } })).toBe(CONNECTION)
  })

  it('las credenciales incorrectas dan el mensaje de la API', () => {
    const error = {
      response: {
        status: 401,
        data: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos' }
      }
    }

    expect(getErrorMessage(error)).toBe('Usuario o contraseña incorrectos')
  })

  it('un error interno de la API da el mensaje genérico', () => {
    const error = { response: { status: 500, data: { code: 'INTERNAL_ERROR', message: 'Error interno' } } }

    expect(getErrorMessage(error)).toBe(GENERIC)
  })

  it('una validación de la API da el mensaje genérico, no el texto técnico', () => {
    const error = {
      response: {
        status: 400,
        data: { code: 'VALIDATION_ERROR', message: 'username: El usuario es obligatorio' }
      }
    }

    expect(getErrorMessage(error)).toBe(GENERIC)
  })
})
