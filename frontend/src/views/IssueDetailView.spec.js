import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import IssueDetailView from './IssueDetailView.vue'
import { fetchAudit } from '../api/audits'
import { changeIssueStatus, fetchIssue } from '../api/issues'
import { todayIso } from '../dashboard/loadDashboard'

vi.mock('../api/issues', () => ({
  fetchIssue: vi.fn(),
  fetchAllIssues: vi.fn(),
  changeIssueStatus: vi.fn()
}))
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
    global: { plugins: [router, [PrimeVue, { theme: 'none' }]], stubs: { teleport: true } }
  })
  await flushPromises()
  return wrapper
}

function button(wrapper, text) {
  return wrapper.findAll('button').find((candidate) => candidate.text() === text)
}

function retryButton(wrapper) {
  return button(wrapper, 'Reintentar')
}

function dialog(wrapper) {
  return wrapper.find('[role="dialog"]')
}

describe('IssueDetailView', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    fetchIssue.mockReset()
    fetchAudit.mockReset()
    changeIssueStatus.mockReset()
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

  it('cambia el estado y se refresca con la respuesta', async () => {
    const current = issue()
    fetchIssue.mockResolvedValue(current)
    changeIssueStatus.mockResolvedValue(
      issue({
        estado: 'CLOSED',
        closedAt: '2026-11-29T10:00:00',
        overdue: false,
        historial: [
          ...current.historial,
          {
            id: 3,
            fromStatus: 'IN_PROGRESS',
            toStatus: 'CLOSED',
            changedBy: 'eneko.irigoyen',
            changedAt: '2026-11-29T10:00:00',
            comentario: 'Hecho'
          }
        ]
      })
    )
    const wrapper = await mountDetail('7')

    await button(wrapper, 'Cerrar la NC').trigger('click')
    await dialog(wrapper).find('textarea').setValue('Hecho')
    await button(dialog(wrapper), 'Cerrar la NC').trigger('click')
    await flushPromises()

    expect(changeIssueStatus).toHaveBeenCalledWith(7, 'CLOSED', 'Hecho')
    expect(wrapper.find('.issue__tags > *').text()).toBe('Cerrada')
    expect(wrapper.find('section[aria-labelledby="history-title"]').findAll('li')).toHaveLength(3)
    expect(button(wrapper, 'Reabrir la NC')).toBeDefined()
    expect(dialog(wrapper).exists()).toBe(false)
    expect(fetchAudit).toHaveBeenCalledTimes(1)
  })

  it('reabrir sin comentario no llama a la API', async () => {
    fetchIssue.mockResolvedValue(issue({ estado: 'CLOSED', closedAt: '2026-03-20T10:00:00' }))
    const wrapper = await mountDetail('7')

    await button(wrapper, 'Reabrir la NC').trigger('click')
    await button(dialog(wrapper), 'Reabrir la NC').trigger('click')
    await flushPromises()

    expect(changeIssueStatus).not.toHaveBeenCalled()
    expect(dialog(wrapper).text()).toContain('Para reabrir hace falta un comentario')
    expect(dialog(wrapper).find('textarea').attributes('aria-invalid')).toBe('true')
  })
})
