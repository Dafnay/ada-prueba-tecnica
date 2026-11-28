import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import IssueDetailView from './IssueDetailView.vue'

const Empty = { template: '<div />' }

describe('IssueDetailView', () => {
  it('muestra el número de la NC y vuelve al cuadro de mando', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'home', component: Empty },
        { path: '/issues/:id', name: 'issue-detail', component: IssueDetailView, props: true }
      ]
    })
    await router.push('/issues/7')
    await router.isReady()

    const wrapper = mount(IssueDetailView, {
      props: { id: '7' },
      global: { plugins: [router, [PrimeVue, { theme: 'none' }]] }
    })

    expect(wrapper.find('h1').text()).toBe('NC 7')
    const back = wrapper.find('a')
    expect(back.text()).toBe('Volver al cuadro de mando')
    expect(back.attributes('href')).toBe('/')
  })
})
