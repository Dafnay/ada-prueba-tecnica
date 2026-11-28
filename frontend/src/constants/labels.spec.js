import { describe, expect, it } from 'vitest'
import {
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  PRIORITY_SEVERITY,
  SECTION_LABELS,
  STATUS_LABELS,
  label
} from './labels'

describe('labels', () => {
  it('cada estado de la API tiene texto', () => {
    expect(STATUS_LABELS).toEqual({ OPEN: 'Abierta', IN_PROGRESS: 'En curso', CLOSED: 'Cerrada' })
  })

  it('cada prioridad tiene texto, orden y color', () => {
    expect(PRIORITY_LABELS).toEqual({
      LOW: 'Baja',
      MEDIUM: 'Media',
      HIGH: 'Alta',
      CRITICAL: 'Crítica'
    })
    expect(PRIORITY_ORDER).toEqual(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'])
    expect(PRIORITY_SEVERITY).toEqual({
      CRITICAL: 'danger',
      HIGH: 'warn',
      MEDIUM: 'info',
      LOW: 'secondary'
    })
  })

  it('cada sección tiene texto', () => {
    expect(SECTION_LABELS).toEqual({
      COCINA: 'Cocina',
      HABITACIONES: 'Habitaciones',
      PISCINA: 'Piscina',
      SEGURIDAD: 'Seguridad',
      LEGIONELLA: 'Legionela',
      ALMACEN: 'Almacén'
    })
  })

  it('label traduce un valor y deja tal cual uno desconocido', () => {
    expect(label(PRIORITY_LABELS, 'CRITICAL')).toBe('Crítica')
    expect(label(PRIORITY_LABELS, 'X')).toBe('X')
  })
})
