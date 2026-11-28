import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '../layouts/AppLayout.vue'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import { useAuthStore } from '../stores/auth'

export function createAppRouter(history) {
  const router = createRouter({
    history,
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      {
        path: '/',
        component: AppLayout,
        meta: { requiresAuth: true },
        children: [{ path: '', name: 'home', component: HomeView }]
      },
      { path: '/:pathMatch(.*)*', redirect: { name: 'home' } }
    ]
  })

  router.beforeEach((to) => {
    const auth = useAuthStore()
    const loggedIn = auth.hasValidSession()
    if (to.meta.requiresAuth && !loggedIn) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (to.name === 'login' && loggedIn) {
      return { name: 'home' }
    }
    return true
  })

  return router
}

export default createAppRouter(createWebHistory())
