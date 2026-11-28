const NO_DATA = '—'

export function formatDecimal(value) {
  return value.toLocaleString('es-ES', { maximumFractionDigits: 1 })
}

// rate de 0 a 1, o null si no hay dato. Espacio duro antes del %, como pide la tipografía
// española: así la cifra y el símbolo no quedan en líneas distintas.
const NBSP = '\u00a0'

export function formatPercent(rate) {
  return rate === null ? NO_DATA : `${formatDecimal(rate * 100)}${NBSP}%`
}

export function plural(count, singular, pluralText) {
  return `${count} ${count === 1 ? singular : pluralText}`
}
