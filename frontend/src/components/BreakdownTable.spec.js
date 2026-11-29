import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BreakdownTable from './BreakdownTable.vue'

const ITEMS = [
  { key: 'a', label: 'Ana Ruiz', total: 4, overdue: 3 },
  { key: 'b', label: 'Bea Gil', total: 2, overdue: 1 }
]

describe('BreakdownTable', () => {
  it('pinta una fila por elemento con su barra', () => {
    const wrapper = mount(BreakdownTable, { props: { heading: 'Responsable', items: ITEMS } })

    // Las columnas cuentan lo mismo que la barra: vencidas, en plazo y el total de pendientes.
    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual([
      'Responsable',
      'Proporción',
      'Vencidas',
      'En plazo',
      'Pendientes'
    ])
    const rows = wrapper.findAll('tbody tr')
    expect(rows.map((row) => row.findAll('td').map((cell) => cell.text()))).toEqual([
      ['Ana Ruiz', '', '3', '1', '4'],
      ['Bea Gil', '', '1', '1', '2']
    ])
    const bar = rows[1].find('.breakdown__bar')
    expect(bar.attributes('aria-hidden')).toBe('true')
    expect(bar.attributes('style')).toContain('--bar-width: 50%')
    expect(bar.attributes('style')).toContain('--bar-overdue-width: 50%')
  })

  it('sin elementos lo dice y no pinta la tabla', () => {
    const wrapper = mount(BreakdownTable, { props: { heading: 'Hotel', items: [] } })

    expect(wrapper.text()).toBe('Sin NC pendientes')
    expect(wrapper.find('table').exists()).toBe(false)
  })
})
