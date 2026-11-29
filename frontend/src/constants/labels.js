// Textos en español de los enums de la API.

export const STATUS_LABELS = {
  OPEN: 'Abierta',
  IN_PROGRESS: 'En curso',
  CLOSED: 'Cerrada'
}

// Ciclo de vida de una NC: el único estado al que se puede pasar desde cada uno.
export const NEXT_STATUS = {
  OPEN: 'IN_PROGRESS',
  IN_PROGRESS: 'CLOSED',
  CLOSED: 'OPEN'
}

// Texto del botón que lleva al siguiente estado, según el estado actual.
export const STATUS_ACTION_LABELS = {
  OPEN: 'Pasar a en curso',
  IN_PROGRESS: 'Cerrar la NC',
  CLOSED: 'Reabrir la NC'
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
