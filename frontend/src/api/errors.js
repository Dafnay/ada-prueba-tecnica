const CONNECTION_MESSAGE = 'No se puede conectar con el servidor. Inténtalo de nuevo en unos minutos.'
const GENERIC_MESSAGE = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.'

// Códigos de la API cuyo "message" está pensado para enseñarse al usuario.
const USER_FACING_CODES = [
  'AUTH_INVALID_CREDENTIALS',
  'RESOURCE_NOT_FOUND',
  'INVALID_TRANSITION',
  'STATUS_UNCHANGED',
  'COMMENT_REQUIRED'
]

export function getErrorMessage(error) {
  const response = error?.response
  if (!response) {
    return CONNECTION_MESSAGE
  }
  const code = response.data?.code
  // Con la API caída, el proxy de Vite responde 5xx sin cuerpo JSON (sin "code").
  if (response.status >= 500 && !code) {
    return CONNECTION_MESSAGE
  }
  if (USER_FACING_CODES.includes(code) && response.data.message) {
    return response.data.message
  }
  return GENERIC_MESSAGE
}
