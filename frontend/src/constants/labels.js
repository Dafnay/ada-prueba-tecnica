// Textos en español de los enums de la API.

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

export const AUDIT_STATUS_LABELS = {
  COMPLETED: 'Completada',
  IN_REVIEW: 'En revisión'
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

// severity del Tag de PrimeVue para cada estado. Sin secondary, que en Aura no tiene fondo propio
// sobre el gris de la página.
export const STATUS_SEVERITY = {
  OPEN: 'info',
  IN_PROGRESS: 'info',
  CLOSED: 'success'
}

export function label(map, value) {
  return map[value] ?? value
}
