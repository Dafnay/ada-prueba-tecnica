// Textos en español de los enums de la API. Sin librería de i18n: el enunciado solo pide español.

export const STATUS_LABELS = {
  OPEN: 'Abierta',
  IN_PROGRESS: 'En curso',
  CLOSED: 'Cerrada'
}

export const PRIORITY_LABELS = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Crítica'
}

export const SECTION_LABELS = {
  COCINA: 'Cocina',
  HABITACIONES: 'Habitaciones',
  PISCINA: 'Piscina',
  SEGURIDAD: 'Seguridad',
  LEGIONELLA: 'Legionela',
  ALMACEN: 'Almacén'
}

// De la más urgente a la menos.
export const PRIORITY_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']

// severity del Tag de PrimeVue para cada prioridad.
export const PRIORITY_SEVERITY = {
  CRITICAL: 'danger',
  HIGH: 'warn',
  MEDIUM: 'info',
  LOW: 'secondary'
}

export function label(map, value) {
  return map[value] ?? value
}
