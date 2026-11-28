import axios from 'axios'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15000
})

let unauthorizedHandler = null

// Se registra desde fuera (createAdaApp) para que http.js no dependa del router ni del store.
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('ada_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    // Solo el 401 de token inválido o caducado. El 401 del login trae
    // AUTH_INVALID_CREDENTIALS y no debe cerrar nada ni redirigir.
    const isExpiredToken =
      error.response?.status === 401 && error.response.data?.code === 'UNAUTHORIZED'
    if (isExpiredToken && unauthorizedHandler) {
      unauthorizedHandler()
    }
    return Promise.reject(error)
  }
)

export default http
