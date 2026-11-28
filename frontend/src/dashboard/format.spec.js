import { describe, expect, it } from 'vitest'
import { formatDecimal, formatPercent, plural } from './format'

describe('format', () => {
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
})
