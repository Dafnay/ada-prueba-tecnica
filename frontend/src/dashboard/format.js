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

// Las fechas de la API no llevan zona y se escriben tal cual: se montan en UTC con sus
// componentes y se formatean en UTC, así ninguna zona horaria mueve el día ni la hora.
const DATE_OPTIONS = { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
const DATE_TIME_OPTIONS = { ...DATE_OPTIONS, hour: '2-digit', minute: '2-digit' }

function asUtc(iso) {
  const [year, month, day, hour = 0, minute = 0] = iso.split(/[-T:]/).map(Number)
  return new Date(Date.UTC(year, month - 1, day, hour, minute))
}

export function formatDate(iso) {
  return iso ? asUtc(iso).toLocaleDateString('es-ES', DATE_OPTIONS) : NO_DATA
}

export function formatDateTime(iso) {
  return asUtc(iso).toLocaleString('es-ES', DATE_TIME_OPTIONS)
}

const DAY_MS = 24 * 60 * 60 * 1000

// Días entre dos fechas AAAA-MM-DD. Se leen como medianoche UTC para que un cambio de hora no
// reste ni sume una hora a la cuenta.
export function daysBetween(from, to) {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS
}
