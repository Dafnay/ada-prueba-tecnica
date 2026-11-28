import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import LoginView from './LoginView.vue'
import { useAuthStore } from '../stores/auth'

const Empty = { template: '<div />' }

async function mountLogin(path = '/login') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      { path: '/', name: 'home', component: Empty },
      { path: '/x', name: 'x', component: Empty }
    ]
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(LoginView, {
    global: { plugins: [router, [PrimeVue, { theme: 'none' }]] }
  })
  return { wrapper, router }
}

describe('LoginView', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('muestra el título como encabezado', async () => {
    const { wrapper } = await mountLogin()

    expect(wrapper.find('h1').text()).toBe('ADA / Preverisk')
  })

  it('envía el usuario sin espacios y va al inicio', async () => {
    const auth = useAuthStore()
    const login = vi.spyOn(auth, 'login').mockResolvedValue()
    const { wrapper, router } = await mountLogin()

    await wrapper.find('input#username').setValue('  eneko.irigoyen ')
    await wrapper.find('input#password').setValue('password')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(login).toHaveBeenCalledWith('eneko.irigoyen', 'password')
    expect(router.currentRoute.value.name).toBe('home')
  })

  it('vuelve a la ruta del redirect', async () => {
    const auth = useAuthStore()
    vi.spyOn(auth, 'login').mockResolvedValue()
    const { wrapper, router } = await mountLogin('/login?redirect=/x')

    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue('password')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/x')
  })

  it('no sigue un redirect a otro dominio', async () => {
    const auth = useAuthStore()
    vi.spyOn(auth, 'login').mockResolvedValue()
    const { wrapper, router } = await mountLogin('/login?redirect=//evil.com')

    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue('password')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('home')
  })

  it('cada etiqueta apunta a su campo', async () => {
    const { wrapper } = await mountLogin()

    expect(wrapper.find('label[for="username"]').exists()).toBe(true)
    expect(wrapper.find('label[for="password"]').exists()).toBe(true)
    expect(wrapper.find('input#username').exists()).toBe(true)
    expect(wrapper.find('input#password').exists()).toBe(true)
  })
})
