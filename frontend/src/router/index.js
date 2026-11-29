import { createRouter } from 'vue-router'
import AppLayout from '../layouts/AppLayout.vue'
import DashboardView from '../views/DashboardView.vue'
import IssueDetailView from '../views/IssueDetailView.vue'
import LoginView from '../views/LoginView.vue'
import { SESSION_EXPIRED_REASON, useAuthStore } from '../stores/auth'

export function createAppRouter(history) {
  const router = createRouter({
    history,
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      {
        path: '/',
        component: AppLayout,
        meta: { requiresAuth: true },
        children: [
          { path: '', name: 'home', component: DashboardView },
          { path: 'issues/:id', name: 'issue-detail', component: IssueDetailView, props: true }
        ]
      },
      { path: '/:pathMatch(.*)*', redirect: { name: 'home' } }
    ]
  })

  router.beforeEach((to) => {
    const auth = useAuthStore()
    const loggedIn = auth.hasValidSession()
    if (to.meta.requiresAuth && !loggedIn) {
      // Había sesión y ha caducado: se borra y el login lo avisa.
      const expiredInMemory = auth.token !== ''
      if (expiredInMemory) {
        auth.clearSession()
      }
      const expired = auth.consumeExpiredOnLoad() || expiredInMemory
      const query = { redirect: to.fullPath }
      if (expired) {
        query.reason = SESSION_EXPIRED_REASON
      }
      return { name: 'login', query }
    }
    if (to.name === 'login' && loggedIn) {
      return { name: 'home' }
    }
    return true
  })

  return router
}
