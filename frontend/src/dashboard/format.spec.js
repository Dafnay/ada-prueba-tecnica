import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import process from 'node:process'
import { formatDate, formatDateTime, formatDecimal, formatPercent, plural } from './format'

describe('format', () => {
  const originalTz = process.env.TZ

  beforeAll(() => {
    // En Los Ángeles, una fecha movida por la zona horaria cambiaría de día o de hora.
    process.env.TZ = 'America/Los_Angeles'
  })

  afterAll(() => {
    process.env.TZ = originalTz
  })

  it('formatDecimal usa coma y como mucho un decimal', () => {
    expect(formatDecimal(14.38)).toBe('14,4')
    expect(formatDecimal(10)).toBe('10')
  })

  it('formatPercent da un porcentaje con coma, o — sin dato', () => {
    // Espacio duro antes del %: la cifra y el símbolo no se separan al cambiar de línea.
    expect(formatPercent(0.745)).toBe('74,5\u00a0%')
    expect(formatPercent(1)).toBe('100\u00a0%')
    expect(formatPercent(null)).toBe('—')
  })

  it('plural usa el singular con 1', () => {
    expect(plural(1, 'día', 'días')).toBe('1 día')
    expect(plural(3, 'día', 'días')).toBe('3 días')
    expect(plural(0, 'día', 'días')).toBe('0 días')
  })

  it('formatDate y formatDateTime escriben la fecha en español', () => {
    expect(formatDate('2026-03-13')).toBe('13 mar 2026')
    expect(formatDate(null)).toBe('—')
    expect(formatDateTime('2026-03-10T16:40:00')).toBe('10 mar 2026, 16:40')
  })
})
