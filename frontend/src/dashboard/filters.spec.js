import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import process from 'node:process'
import { dateToIso, filtersFromQuery, isoToDate, queryFromFilters } from './filters'

describe('filters', () => {
  const originalTz = process.env.TZ

  beforeAll(() => {
    // En Madrid, medianoche y media del 1 de enero en UTC todavía es 31 de diciembre.
    process.env.TZ = 'Europe/Madrid'
  })

  afterAll(() => {
    process.env.TZ = originalTz
  })

  it('la URL solo deja pasar filtros válidos', () => {
    expect(
      filtersFromQuery({
        hotelId: '3',
        section: 'SEGURIDAD',
        priority: 'CRITICAL',
        from: '2026-01-01',
        to: '2026-06-30',
        otra: 'x'
      })
    ).toEqual({
      hotelId: 3,
      section: 'SEGURIDAD',
      priority: 'CRITICAL',
      from: '2026-01-01',
      to: '2026-06-30'
    })

    for (const query of [
      { section: 'FOO' },
      { section: ['SEGURIDAD', 'COCINA'] },
      { priority: 'URGENTE' },
      { hotelId: 'abc' },
      { hotelId: '-1' },
      { hotelId: '0' },
      { hotelId: '2.5' },
      { from: '2026-13-01' },
      { from: '2026-02-30' },
      { to: '1/1/2026' }
    ]) {
      expect(filtersFromQuery(query), JSON.stringify(query)).toEqual({})
    }

    // Un rango al revés no tiene NC: se descartan las dos fechas.
    expect(filtersFromQuery({ from: '2026-06-30', to: '2026-01-01', priority: 'LOW' })).toEqual({
      priority: 'LOW'
    })
  })

  it('ida y vuelta entre filtros y URL, sin claves vacías', () => {
    const filters = { hotelId: 3, section: 'SEGURIDAD', from: '2026-01-01' }
    const query = queryFromFilters({ ...filters, priority: null, to: undefined })

    expect(query).toEqual({ hotelId: '3', section: 'SEGURIDAD', from: '2026-01-01' })
    expect(filtersFromQuery(query)).toEqual(filters)

    expect(dateToIso(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01')
    const date = isoToDate('2026-01-01')
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 0, 1])
  })
})
