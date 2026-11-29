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

  it('la URL manda en la carga', async () => {
    loadDashboard.mockResolvedValue(RESULT)
    const valid = await mountDashboard('/?section=SEGURIDAD')
    await flushPromises()
    expect(loadDashboard).toHaveBeenLastCalledWith({ section: 'SEGURIDAD' })
    valid.wrapper.unmount()

    loadDashboard.mockClear()
    const { wrapper, router } = await mountDashboard('/')
    await flushPromises()

    filterSelect(wrapper, 'filter-priority').vm.$emit('update:modelValue', 'CRITICAL')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ priority: 'CRITICAL' })
    expect(loadDashboard).toHaveBeenLastCalledWith({ priority: 'CRITICAL' })

    await wrapper.findAll('button').find((button) => button.text() === 'Quitar filtros').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
    expect(loadDashboard).toHaveBeenLastCalledWith({})
  })
})
