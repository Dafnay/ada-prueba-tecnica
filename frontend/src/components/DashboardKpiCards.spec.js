import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import DashboardKpiCards from './DashboardKpiCards.vue'

const KPIS = {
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

describe('DashboardKpiCards', () => {
  it('muestra las cifras clave', () => {
    const wrapper = mount(DashboardKpiCards, { props: { kpis: KPIS } })

    expect(kpi(wrapper, 'Pendientes')).toEqual({
      value: '145',
      detail: '80 abiertas · 65 en curso'
    })
    expect(kpi(wrapper, 'Vencidas')).toEqual({ value: '68', detail: '46,9 % de las pendientes' })
    expect(kpi(wrapper, 'Críticas y altas pendientes').value).toBe('65')
    expect(kpi(wrapper, 'Vencen en 7 días').value).toBe('13')
    expect(kpi(wrapper, 'Cerradas en plazo')).toEqual({
      value: '74,5 %',
      detail: 'de 255 cerradas'
    })
    expect(kpi(wrapper, 'Días medios hasta el cierre').value).toBe('14,4')
  })

  it('sin datos muestra —', () => {
    const wrapper = mount(DashboardKpiCards, {
      props: {
        kpis: {
          ...KPIS,
          pending: 0,
          open: 0,
          inProgress: 0,
          overdue: 0,
          closed: 0,
          closedOnTimeRate: null,
          avgDaysToClose: null
        }
      }
    })

    expect(kpi(wrapper, 'Vencidas').detail).toBe('—')
    expect(kpi(wrapper, 'Cerradas en plazo').value).toBe('—')
    expect(kpi(wrapper, 'Días medios hasta el cierre').value).toBe('—')
  })
})
