import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import DashboardView from './DashboardView.vue'
import Select from 'primevue/select'
import { fetchHotels } from '../api/hotels'
import { loadDashboard } from '../dashboard/loadDashboard'

vi.mock('../dashboard/loadDashboard', () => ({ loadDashboard: vi.fn() }))
vi.mock('../api/hotels', () => ({ fetchHotels: vi.fn() }))

const RESULT = {
  kpis: {
    pending: 145,
    open: 80,
    inProgress: 65,
    overdue: 68,
    criticalOrHighPending: 65,
    dueSoon: 13,
    closed: 255,
    closedOnTimeRate: 0.745,
    avgDaysToClose: 14.38
  },
  attention: [],
  byResponsable: [{ key: 'Ana Ruiz', label: 'Ana Ruiz', total: 4, overdue: 3 }],
  bySection: [{ key: 'SEGURIDAD', label: 'Seguridad', total: 4, overdue: 3 }],
  byHotel: [{ key: 'Hotel Uno', label: 'Hotel Uno', total: 4, overdue: 3 }],
  byPriority: [{ key: 'CRITICAL', label: 'Crítica', total: 4, overdue: 3 }]
}

function attentionItem(id, overrides = {}) {
  return {
    id,
    titulo: `NC vencida ${id}`,
    responsable: 'Ana Ruiz',
    hotelNombre: 'Hotel Uno',
    seccion: 'SEGURIDAD',
    prioridad: 'CRITICAL',
    daysLate: 10,
    ...overrides
  }
}

const NETWORK_ERROR = { code: 'ERR_NETWORK' }

async function mountDashboard(path = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: DashboardView },
      { path: '/issues/:id', name: 'issue-detail', component: { template: '<div />' } }
    ]
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(DashboardView, {
    global: { plugins: [router, [PrimeVue, { theme: 'none' }]] }
  })
  return { wrapper, router }
}

function deferred() {
  let resolve
  const promise = new Promise((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function withPending(pending) {
  return { ...RESULT, kpis: { ...RESULT.kpis, pending } }
}

function filterSelect(wrapper, inputId) {
  return wrapper.findAllComponents(Select).find((select) => select.props('inputId') === inputId)
}

function kpi(wrapper, labelText) {
  const card = wrapper
    .findAll('.kpi')
    .find((item) => item.find('.kpi__label').text() === labelText)
  if (!card) {
    throw new Error(`No hay tarjeta "${labelText}"`)
  }
  return {
    value: card.find('.kpi__value').text(),
    detail: card.find('.kpi__detail').exists() ? card.find('.kpi__detail').text() : ''
  }
}

describe('DashboardView', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    loadDashboard.mockReset()
    fetchHotels.mockReset()
    fetchHotels.mockResolvedValue([{ id: 3, nombre: 'Hotel Uno' }])
  })

  it('muestra las cifras clave', async () => {
    loadDashboard.mockResolvedValue(RESULT)
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(kpi(wrapper, 'Pendientes')).toEqual({
      value: '145',
      detail: '80 abiertas · 65 en curso'
    })
    expect(kpi(wrapper, 'Vencidas')).toEqual({ value: '68', detail: '46,9\u00a0% de las pendientes' })
    expect(kpi(wrapper, 'Críticas y altas pendientes').value).toBe('65')
    expect(kpi(wrapper, 'Vencen en 7 días').value).toBe('13')
    expect(kpi(wrapper, 'Cerradas en plazo')).toEqual({
      value: '74,5\u00a0%',
      detail: 'de 255 cerradas'
    })
    expect(kpi(wrapper, 'Días medios hasta el cierre').value).toBe('14,4')
  })

  it('anuncia la carga', async () => {
    loadDashboard.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(wrapper.find('section').attributes('aria-busy')).toBe('true')
    expect(wrapper.find('[aria-label="Cargando el cuadro de mando"]').exists()).toBe(true)
    expect(wrapper.findAll('.kpi')).toHaveLength(0)
  })

  it('explica un error y permite reintentar', async () => {
    loadDashboard.mockRejectedValueOnce(NETWORK_ERROR).mockResolvedValueOnce(RESULT)
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('No se puede conectar con el servidor')
    expect(wrapper.findAll('.kpi')).toHaveLength(0)

    await wrapper.findAll('button').find((button) => button.text() === 'Reintentar').trigger('click')
    await flushPromises()

    expect(loadDashboard).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(kpi(wrapper, 'Pendientes').value).toBe('145')
  })

  it('sin datos muestra —', async () => {
    loadDashboard.mockResolvedValue({
      ...RESULT,
      kpis: {
        ...RESULT.kpis,
        pending: 0,
        open: 0,
        inProgress: 0,
        overdue: 0,
        closed: 0,
        closedOnTimeRate: null,
        avgDaysToClose: null
      }
    })
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(kpi(wrapper, 'Vencidas').detail).toBe('—')
    expect(kpi(wrapper, 'Cerradas en plazo').value).toBe('—')
    expect(kpi(wrapper, 'Días medios hasta el cierre').value).toBe('—')
  })

  it('requiere atención pinta 10 filas por página con su enlace', async () => {
    const attention = Array.from({ length: 12 }, (_, index) => attentionItem(index + 1))
    loadDashboard.mockResolvedValue({ ...RESULT, attention })
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(wrapper.find('#attention-title').text()).toBe('Requiere atención')
    const rows = wrapper.findAll('.dashboard__attention tbody tr')
    expect(rows).toHaveLength(10)
    const link = rows[0].find('a')
    expect(link.text()).toBe('NC vencida 1')
    expect(link.attributes('href')).toBe('/issues/1')
    expect(rows[0].text()).toContain('Ana Ruiz')
  })

  it('la URL manda en la carga', async () => {
    loadDashboard.mockResolvedValue(RESULT)
    const valid = await mountDashboard('/?section=SEGURIDAD')
    await flushPromises()
    expect(loadDashboard).toHaveBeenLastCalledWith({ section: 'SEGURIDAD' })
    valid.wrapper.unmount()

    loadDashboard.mockClear()
    const { wrapper, router } = await mountDashboard('/?section=FOO')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
    expect(loadDashboard.mock.calls).toEqual([[{}]])

    filterSelect(wrapper, 'filter-priority').vm.$emit('update:modelValue', 'CRITICAL')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ priority: 'CRITICAL' })
    expect(loadDashboard).toHaveBeenLastCalledWith({ priority: 'CRITICAL' })

    await wrapper.findAll('button').find((button) => button.text() === 'Quitar filtros').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
    expect(loadDashboard).toHaveBeenLastCalledWith({})
  })

  it('solo se pinta la última carga', async () => {
    const slow = deferred()
    const fast = deferred()
    loadDashboard.mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise)
    const { wrapper, router } = await mountDashboard('/?priority=LOW')
    await router.push('/?priority=HIGH')
    await flushPromises()

    fast.resolve(withPending(2))
    await flushPromises()
    slow.resolve(withPending(1))
    await flushPromises()

    expect(kpi(wrapper, 'Pendientes').value).toBe('2')
  })

  it('si fallan los hoteles, el cuadro sigue', async () => {
    fetchHotels.mockRejectedValue(NETWORK_ERROR)
    loadDashboard.mockResolvedValue(RESULT)
    const { wrapper } = await mountDashboard()
    await flushPromises()

    const hotel = wrapper.find('#filter-hotel')
    expect(hotel.attributes('aria-disabled')).toBe('true')
    expect(hotel.text()).toBe('No se pudieron cargar los hoteles')
    expect(kpi(wrapper, 'Pendientes').value).toBe('145')
  })
})
