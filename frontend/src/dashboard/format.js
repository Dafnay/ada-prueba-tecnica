const NO_DATA = '—'

export function formatDecimal(value) {
  return value.toLocaleString('es-ES', { maximumFractionDigits: 1 })
}

// rate de 0 a 1, o null si no hay dato.
export function formatPercent(rate) {
  return rate === null ? NO_DATA : `${formatDecimal(rate * 100)} %`
}

export function plural(count, singular, pluralText) {
  return `${count} ${count === 1 ? singular : pluralText}`
}
