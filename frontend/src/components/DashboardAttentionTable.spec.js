import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import DashboardAttentionTable from './DashboardAttentionTable.vue'

function attentionItem(id) {
  return {
    id,
    titulo: `NC vencida ${id}`,
    responsable: 'Ana Ruiz',
    hotelNombre: 'Hotel Uno',
    seccion: 'SEGURIDAD',
    prioridad: 'CRITICAL',
    daysLate: 10
  }
}

describe('DashboardAttentionTable', () => {
  it('pinta 10 filas por página con su enlace', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/issues/:id', name: 'issue-detail', component: { template: '<div />' } }]
    })
    const items = Array.from({ length: 12 }, (_, index) => attentionItem(index + 1))
    const wrapper = mount(DashboardAttentionTable, {
      props: { items },
      global: { plugins: [router, [PrimeVue, { theme: 'none' }]] }
    })

    expect(wrapper.find('#attention-title').text()).toBe('Requiere atención')
    const rows = wrapper.findAll('.dashboard__attention tbody tr')
    expect(rows).toHaveLength(10)
    const link = rows[0].find('a')
    expect(link.text()).toBe('NC vencida 1')
    expect(link.attributes('href')).toBe('/issues/1')
    expect(rows[0].text()).toContain('Ana Ruiz')
  })
})
