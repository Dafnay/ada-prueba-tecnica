import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import IssueDetailView from './IssueDetailView.vue'
import { fetchAudit } from '../api/audits'
import { fetchIssue } from '../api/issues'
import { todayIso } from '../dashboard/loadDashboard'

vi.mock('../api/issues', () => ({ fetchIssue: vi.fn(), fetchAllIssues: vi.fn() }))
vi.mock('../api/audits', () => ({ fetchAudit: vi.fn() }))

function daysBeforeToday(days) {
  const date = new Date(`${todayIso()}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

function issue(overrides = {}) {
  return {
    id: 7,
    auditId: 18,
    auditPlantilla: 'ADA Prevención de legionela',
    hotelId: 4,
    hotelNombre: 'Hotel Yeso y Jaramago',
    ciudad: 'Teruel',
    titulo: 'Temperatura de agua fría por encima de 25 °C',
    descripcion: 'Circuito de agua fría a 27 °C.',
    seccion: 'LEGIONELLA',
    prioridad: 'CRITICAL',
    estado: 'IN_PROGRESS',
    responsable: 'Elodia Jara',
    openedAt: '2026-03-10T16:40:00',
    dueDate: daysBeforeToday(10),
    closedAt: null,
    overdue: true,
    historial: [
      {
        id: 1,
        fromStatus: null,
        toStatus: 'OPEN',
        changedBy: 'nagore.zubizarreta',
        changedAt: '2026-03-10T16:40:00',
        comentario: 'Evidencia adjunta en el informe.'
      },
      {
        id: 2,
        fromStatus: 'OPEN',
        toStatus: 'IN_PROGRESS',
        changedBy: 'idoia.cebrian',
        changedAt: '2026-03-12T18:40:00',
        comentario: 'Se asigna a mantenimiento.'
      }
    ],
    ...overrides
  }
}

const NOT_FOUND = {
  response: { status: 404, data: { code: 'RESOURCE_NOT_FOUND', message: 'No existe la NC 99999' } }
}

async function mountDetail(id) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/issues/:id', name: 'issue-detail', component: IssueDetailView, props: true }
    ]
  })
  await router.push(`/issues/${id}`)
  await router.isReady()
  const wrapper = mount(IssueDetailView, {
    props: { id },
    global: { plugins: [router, [PrimeVue, { theme: 'none' }]] }
  })
  await flushPromises()
  return wrapper
}

function retryButton(wrapper) {
  return wrapper.findAll('button').find((button) => button.text() === 'Reintentar')
}

describe('IssueDetailView', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    fetchIssue.mockReset()
    fetchAudit.mockReset()
  })

  it('pinta la NC con su hotel y su historial', async () => {
    fetchIssue.mockResolvedValue(issue())
    const wrapper = await mountDetail('7')

    expect(fetchIssue).toHaveBeenCalledWith(7)
    expect(wrapper.find('h1').text()).toBe('Temperatura de agua fría por encima de 25 °C')
    expect(wrapper.findAll('.issue__tags > *').map((tag) => tag.text())).toEqual([
      'En curso',
      'Crítica',
      'Vencida hace 10 días'
    ])
    const text = wrapper.text()
    for (const expected of [
      'Legionela',
      'Elodia Jara',
      'Hotel Yeso y Jaramago',
      'Teruel'
    ]) {
      expect(text).toContain(expected)
    }
    const events = wrapper.find('section[aria-labelledby="history-title"]').findAll('li')
    expect(events).toHaveLength(2)
    expect(events[0].text()).toContain('Abierta')
    expect(events[0].text()).not.toContain('→')
    expect(events[1].text()).toContain('Abierta → En curso')
    expect(events[1].text()).toContain('12 mar 2026, 18:40 · idoia.cebrian')
    expect(events[1].text()).toContain('Se asigna a mantenimiento.')
  })

  it('un id no válido no llama a la API y lo dice', async () => {
    const wrapper = await mountDetail('abc')

    expect(fetchIssue).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('El identificador de la NC no es válido')
    expect(retryButton(wrapper)).toBeUndefined()
  })

  it('una NC que no existe lo dice sin ofrecer reintentar', async () => {
    fetchIssue.mockRejectedValue(NOT_FOUND)
    const wrapper = await mountDetail('99999')

    expect(wrapper.text()).toContain('No existe la NC 99999')
    expect(retryButton(wrapper)).toBeUndefined()
  })

  it('un error de red permite reintentar', async () => {
    fetchIssue.mockRejectedValueOnce({ code: 'ERR_NETWORK' }).mockResolvedValueOnce(issue())
    const wrapper = await mountDetail('7')

    expect(wrapper.text()).toContain('No se puede conectar con el servidor')
    await retryButton(wrapper).trigger('click')
    await flushPromises()

    expect(fetchIssue).toHaveBeenCalledTimes(2)
    expect(wrapper.find('h1').text()).toBe('Temperatura de agua fría por encima de 25 °C')
  })

  it('si falla la auditoría, el detalle sigue', async () => {
    fetchIssue.mockResolvedValue(issue())
    fetchAudit.mockRejectedValue({ code: 'ERR_NETWORK' })
    const wrapper = await mountDetail('7')

    const audit = wrapper.find('section[aria-labelledby="audit-title"]').text()
    expect(audit).toContain('ADA Prevención de legionela')
    expect(audit).toContain('No se pudieron cargar los datos de la auditoría')
    expect(wrapper.find('h1').text()).toBe('Temperatura de agua fría por encima de 25 °C')
  })
})
