import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import AppLayout from './AppLayout.vue'
import { useAuthStore } from '../stores/auth'

const Empty = { template: '<div />' }

async function mountLayout() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: Empty },
      { path: '/', component: AppLayout, children: [{ path: '', name: 'home', component: Empty }] }
    ]
  })
  await router.push('/')
  await router.isReady()
  const wrapper = mount({ template: '<router-view />' }, {
    global: { plugins: [router, [PrimeVue, { theme: 'none' }]] }
  })
  return { wrapper, router }
}

describe('AppLayout', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    useAuthStore().setSession({
      token: 't',
      username: 'eneko.irigoyen',
      displayName: 'Eneko Irigoyen',
      expiresInMs: 60000
    })
  })

  it('muestra el nombre del usuario', async () => {
    const { wrapper } = await mountLayout()

    expect(wrapper.text()).toContain('Eneko Irigoyen')
  })

  it('la cabecera es un banner', async () => {
    const { wrapper } = await mountLayout()

    expect(wrapper.find('header [role="toolbar"]').exists()).toBe(true)
  })

  it('cerrar sesión borra la sesión y va al login', async () => {
    const { wrapper, router } = await mountLayout()

    await wrapper.find('button[aria-label="Cerrar sesión"]').trigger('click')
    await flushPromises()

    expect(useAuthStore().hasValidSession()).toBe(false)
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('muestra las iniciales sin anunciarlas', async () => {
    useAuthStore().setSession({
      token: 't',
      username: 'aranzazu.pellicer',
      displayName: 'Aránzazu Pellicer',
      expiresInMs: 60000
    })

    const { wrapper } = await mountLayout()

    const avatar = wrapper.find('.layout__avatar')
    expect(avatar.exists()).toBe(true)
    expect(avatar.text()).toBe('AP')
    expect(avatar.attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.layout__name').text()).toBe('Aránzazu Pellicer')
  })

  it('sin nombre no pinta las iniciales', async () => {
    useAuthStore().setSession({ token: 't', username: 'x', displayName: '', expiresInMs: 60000 })

    const { wrapper } = await mountLayout()

    expect(wrapper.find('.layout__avatar').exists()).toBe(false)
  })
})
