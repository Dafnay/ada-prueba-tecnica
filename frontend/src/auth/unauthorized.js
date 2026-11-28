import { setUnauthorizedHandler } from '../api/http'

export function installUnauthorizedHandler({ auth, router }) {
  setUnauthorizedHandler(() => {
    auth.clearSession()
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
  })
}
