import { setUnauthorizedHandler } from '../api/http'
import { SESSION_EXPIRED_REASON } from '../stores/auth'

export function installUnauthorizedHandler({ auth, router }) {
  setUnauthorizedHandler(() => {
    auth.clearSession()
    router.push({
      name: 'login',
      query: { redirect: router.currentRoute.value.fullPath, reason: SESSION_EXPIRED_REASON }
    })
  })
}
