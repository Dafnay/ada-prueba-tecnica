import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import LoginView from './LoginView.vue'
import { useAuthStore } from '../stores/auth'

const CREDENTIALS_ERROR = {
  response: {
    status: 401,
    data: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos' }
  }
}

const Empty = { template: '<div />' }

async function mountLogin(path = '/login', options = {}) {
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
    global: { plugins: [router, [PrimeVue, { theme: 'none' }]] },
    ...options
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

  it('con los campos vacíos no llama a la API', async () => {
    const login = vi.spyOn(useAuthStore(), 'login').mockResolvedValue()
    const { wrapper } = await mountLogin()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Introduce tu usuario')
    expect(wrapper.text()).toContain('Introduce tu contraseña')
    expect(login).not.toHaveBeenCalled()
  })

  it('el usuario con solo espacios cuenta como vacío', async () => {
    const login = vi.spyOn(useAuthStore(), 'login').mockResolvedValue()
    const { wrapper } = await mountLogin()

    await wrapper.find('input#username').setValue('   ')
    await wrapper.find('input#password').setValue('password')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Introduce tu usuario')
    expect(login).not.toHaveBeenCalled()
  })

  it('envía la contraseña tal cual, sin recortar', async () => {
    const login = vi.spyOn(useAuthStore(), 'login').mockResolvedValue()
    const { wrapper } = await mountLogin()

    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue(' pass ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(login).toHaveBeenCalledWith('eneko.irigoyen', ' pass ')
  })

  it('marca los dos campos con error para lectores de pantalla', async () => {
    const { wrapper } = await mountLogin()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const user = wrapper.find('input#username')
    const pass = wrapper.find('input#password')
    expect(user.attributes('aria-invalid')).toBe('true')
    expect(user.attributes('aria-describedby')).toBe('username-error')
    expect(pass.attributes('aria-invalid')).toBe('true')
    expect(pass.attributes('aria-describedby')).toBe('password-error')
    expect(wrapper.find('#username-error').text()).toBe('Introduce tu usuario')
    expect(wrapper.find('#password-error').text()).toBe('Introduce tu contraseña')
  })

  it('sin errores, los campos no se marcan', async () => {
    const { wrapper } = await mountLogin()

    for (const id of ['username', 'password']) {
      expect(wrapper.find(`input#${id}`).attributes('aria-invalid')).toBeUndefined()
      expect(wrapper.find(`input#${id}`).attributes('aria-describedby')).toBeUndefined()
    }
  })

  it('lleva el foco al primer campo con error', async () => {
    const { wrapper } = await mountLogin('/login', { attachTo: document.body })

    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(document.activeElement.id).toBe('username')

    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(document.activeElement.id).toBe('password')

    wrapper.unmount()
  })

  it('los errores de campo no son alertas', async () => {
    const { wrapper } = await mountLogin()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.findAll('[role="alert"]')).toHaveLength(0)
  })

  it('muestra el error de la API como alerta', async () => {
    vi.spyOn(useAuthStore(), 'login').mockRejectedValue(CREDENTIALS_ERROR)
    const { wrapper, router } = await mountLogin()

    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue('mala')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const alerts = wrapper.findAll('[role="alert"]')
    expect(alerts).toHaveLength(1)
    expect(alerts[0].text()).toContain('Usuario o contraseña incorrectos')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('muestra el error de conexión', async () => {
    vi.spyOn(useAuthStore(), 'login').mockRejectedValue({ code: 'ERR_NETWORK' })
    const { wrapper } = await mountLogin()

    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue('password')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('No se puede conectar con el servidor')
  })

  it('el error de la API desaparece al volver a enviar', async () => {
    const login = vi.spyOn(useAuthStore(), 'login').mockRejectedValueOnce(CREDENTIALS_ERROR)
    const { wrapper } = await mountLogin()
    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue('mala')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1)

    login.mockResolvedValue()
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.findAll('[role="alert"]')).toHaveLength(0)
  })

  it('no envía dos veces', async () => {
    let resolveLogin
    const login = vi
      .spyOn(useAuthStore(), 'login')
      .mockImplementation(() => new Promise((resolve) => { resolveLogin = resolve }))
    const { wrapper } = await mountLogin()
    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue('password')

    await wrapper.find('form').trigger('submit')
    await wrapper.find('form').trigger('submit')
    resolveLogin()
    await flushPromises()

    expect(login).toHaveBeenCalledTimes(1)
  })

  it('avisa de la sesión caducada si llega con ese motivo', async () => {
    const { wrapper } = await mountLogin('/login?reason=session-expired')

    expect(wrapper.text()).toContain('Tu sesión ha caducado. Vuelve a entrar.')
  })

  it('sin motivo, no avisa de sesión caducada', async () => {
    const { wrapper } = await mountLogin()

    expect(wrapper.text()).not.toContain('Tu sesión ha caducado')
  })

  it('el aviso de sesión caducada se oculta al enviar', async () => {
    vi.spyOn(useAuthStore(), 'login').mockRejectedValue(CREDENTIALS_ERROR)
    const { wrapper } = await mountLogin('/login?reason=session-expired')

    await wrapper.find('input#username').setValue('eneko.irigoyen')
    await wrapper.find('input#password').setValue('mala')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).not.toContain('Tu sesión ha caducado')
  })

  it('cada etiqueta apunta a su campo', async () => {
    const { wrapper } = await mountLogin()

    expect(wrapper.find('label[for="username"]').exists()).toBe(true)
    expect(wrapper.find('label[for="password"]').exists()).toBe(true)
    expect(wrapper.find('input#username').exists()).toBe(true)
    expect(wrapper.find('input#password').exists()).toBe(true)
  })
})
