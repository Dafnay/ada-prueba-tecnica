import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import LoginView from './LoginView.vue'

describe('LoginView', () => {
  it('muestra el título de la aplicación', () => {
    const wrapper = mount(LoginView, {
      global: { plugins: [[PrimeVue, { theme: 'none' }]] }
    })

    expect(wrapper.text()).toContain('ADA / Preverisk')
  })
})
