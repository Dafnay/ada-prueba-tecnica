import { describe, expect, it } from 'vitest'
import { getErrorMessage } from './errors'

const CONNECTION = 'No se puede conectar con el servidor. Inténtalo de nuevo en unos minutos.'
const GENERIC = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.'

describe('getErrorMessage', () => {
  it('un error de red da el mensaje de conexión', () => {
    expect(getErrorMessage({ code: 'ERR_NETWORK' })).toBe(CONNECTION)
  })

  it('un 500 sin código (el proxy de Vite con la API caída) da el mensaje de conexión', () => {
    expect(getErrorMessage({ response: { status: 500, data: '' } })).toBe(CONNECTION)
  })

  it('los códigos pensados para el usuario dan el mensaje de la API', () => {
    const credentials = {
      response: {
        status: 401,
        data: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos' }
      }
    }
    const notFound = {
      response: {
        status: 404,
        data: { code: 'RESOURCE_NOT_FOUND', message: 'No existe la NC 99999' }
      }
    }

    expect(getErrorMessage(credentials)).toBe('Usuario o contraseña incorrectos')
    expect(getErrorMessage(notFound)).toBe('No existe la NC 99999')
  })

  it('un error interno de la API da el mensaje genérico', () => {
    const error = { response: { status: 500, data: { code: 'INTERNAL_ERROR', message: 'Error interno' } } }

    expect(getErrorMessage(error)).toBe(GENERIC)
  })
})
