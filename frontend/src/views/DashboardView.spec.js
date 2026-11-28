import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import DashboardView from './DashboardView.vue'
import { loadDashboard } from '../dashboard/loadDashboard'

vi.mock('../dashboard/loadDashboard', () => ({ loadDashboard: vi.fn() }))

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
  }
}

const NETWORK_ERROR = { code: 'ERR_NETWORK' }

async function mountDashboard() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: DashboardView }]
  })
  await router.push('/')
  await router.isReady()
  const wrapper = mount(DashboardView, {
    global: { plugins: [router, [PrimeVue, { theme: 'none' }]] }
  })
  return { wrapper, router }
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
  })

  it('tiene el encabezado del cuadro de mando', async () => {
    loadDashboard.mockResolvedValue(RESULT)
    const { wrapper } = await mountDashboard()

    expect(wrapper.find('h1').text()).toBe('Cuadro de mando')
  })

  it('muestra las cifras clave', async () => {
    loadDashboard.mockResolvedValue(RESULT)
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(kpi(wrapper, 'Pendientes')).toEqual({
      value: '145',
      detail: '80 abiertas · 65 en curso'
    })
    expect(kpi(wrapper, 'Vencidas')).toEqual({ value: '68', detail: '46,9 % de las pendientes' })
    expect(kpi(wrapper, 'Críticas y altas pendientes').value).toBe('65')
    expect(kpi(wrapper, 'Vencen en 7 días').value).toBe('13')
    expect(kpi(wrapper, 'Cerradas en plazo')).toEqual({
      value: '74,5 %',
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

  it('al terminar de cargar ya no está ocupado', async () => {
    loadDashboard.mockResolvedValue(RESULT)
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(wrapper.find('section').attributes('aria-busy')).toBeUndefined()
    expect(wrapper.find('[aria-label="Cargando el cuadro de mando"]').exists()).toBe(false)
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

  it('con 1 usa el singular', async () => {
    loadDashboard.mockResolvedValue({
      kpis: { ...RESULT.kpis, pending: 2, open: 1, inProgress: 1, closed: 1, closedOnTimeRate: 1 }
    })
    const { wrapper } = await mountDashboard()
    await flushPromises()

    expect(kpi(wrapper, 'Pendientes').detail).toBe('1 abierta · 1 en curso')
    expect(kpi(wrapper, 'Cerradas en plazo').detail).toBe('de 1 cerrada')
  })

  it('sin datos muestra —', async () => {
    loadDashboard.mockResolvedValue({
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
})
