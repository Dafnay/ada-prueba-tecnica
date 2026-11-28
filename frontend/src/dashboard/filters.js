import { PRIORITY_LABELS, SECTION_LABELS } from '../constants/labels'

// Filtros del cuadro de mando en la URL: /?hotelId=3&section=SEGURIDAD&priority=CRITICAL&from=…&to=…
// Lo que no es válido se descarta, para no mandar a la API un parámetro que rechazaría.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function single(value) {
  return typeof value === 'string' ? value : undefined
}

function positiveInteger(value) {
  return /^[1-9]\d*$/.test(value ?? '') ? Number(value) : undefined
}

function enumValue(labels, value) {
  return Object.hasOwn(labels, value ?? '') ? value : undefined
}

function isoDate(value) {
  if (!ISO_DATE.test(value ?? '')) {
    return undefined
  }
  // Una fecha imposible como el 30 de febrero se desplaza al mes siguiente al construirla.
  return dateToIso(isoToDate(value)) === value ? value : undefined
}

export function filtersFromQuery(query) {
  const filters = {
    hotelId: positiveInteger(single(query.hotelId)),
    section: enumValue(SECTION_LABELS, single(query.section)),
    priority: enumValue(PRIORITY_LABELS, single(query.priority)),
    from: isoDate(single(query.from)),
    to: isoDate(single(query.to))
  }
  // Un rango al revés no tiene NC: se descartan las dos fechas.
  if (filters.from && filters.to && filters.from > filters.to) {
    filters.from = undefined
    filters.to = undefined
  }
  return withoutEmpty(filters)
}

export function queryFromFilters(filters) {
  return Object.fromEntries(
    Object.entries(withoutEmpty(filters)).map(([key, value]) => [key, String(value)])
  )
}

function withoutEmpty(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined && value !== null && value !== '')
  )
}

// Con la fecha local, no con toISOString(): en España, a medianoche y media del 1 de enero,
// toISOString() todavía da el 31 de diciembre.
export function dateToIso(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function isoToDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}
