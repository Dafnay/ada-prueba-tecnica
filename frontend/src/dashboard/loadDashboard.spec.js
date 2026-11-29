import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import process from 'node:process'
import { fetchAllIssues, fetchIssueAggregates } from '../api/issues'
import { loadDashboard, todayIso } from './loadDashboard'

vi.mock('../api/issues', () => ({ fetchAllIssues: vi.fn(), fetchIssueAggregates: vi.fn() }))

const KPIS = {
  pending: 15,
  open: 9,
  inProgress: 6,
  overdue: 6,
  criticalOrHighPending: 4,
  dueSoon: 2,
  closed: 10,
  closedOnTimeRate: 0.7,
  avgDaysToClose: 3.25
}

// Desordenada a propósito: el orden de pantalla lo pone loadDashboard.
const AGGREGATES = {
  referenceDate: '2026-01-10',
  kpis: KPIS,
  byResponsable: [{ responsable: 'Elodia Jara', total: 2, overdue: 1 }],
  bySection: [
    { seccion: 'HABITACIONES', total: 5, overdue: 1 },
    { seccion: 'COCINA', total: 4, overdue: 3 },
    { seccion: 'PISCINA', total: 6, overdue: 1 },
    { seccion: 'ALMACEN', total: 5, overdue: 1 }
  ],
  byHotel: [{ hotelId: 4, hotelNombre: 'Hotel Yeso y Jaramago', total: 3, overdue: 2 }],
  byPriority: [{ prioridad: 'HIGH', total: 4, overdue: 2 }]
}

const OVERDUE_ISSUE = {
  id: 7,
  titulo: 'Temperatura de agua fría por encima de 25 °C',
  responsable: 'Elodia Jara',
  hotelNombre: 'Hotel Yeso y Jaramago',
  seccion: 'LEGIONELLA',
  prioridad: 'CRITICAL',
  dueDate: '2026-01-07',
  overdue: true
}

describe('loadDashboard', () => {
  const originalTz = process.env.TZ

  beforeAll(() => {
    // En Madrid, medianoche y media del 1 de enero en UTC todavía es 31 de diciembre.
    process.env.TZ = 'Europe/Madrid'
  })

  afterAll(() => {
    process.env.TZ = originalTz
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('combina los agregados y las vencidas en la forma del cuadro de mando', async () => {
    fetchIssueAggregates.mockResolvedValue(AGGREGATES)
    fetchAllIssues.mockResolvedValue([OVERDUE_ISSUE])

    const result = await loadDashboard({ section: 'COCINA' }, '2026-01-10')

    expect(fetchIssueAggregates).toHaveBeenCalledWith({ section: 'COCINA' })
    expect(fetchAllIssues).toHaveBeenCalledWith({
      section: 'COCINA',
      overdue: true,
      sort: ['prioridad,desc', 'dueDate,asc']
    })
    expect(result.kpis).toEqual(KPIS)
    expect(result.attention).toEqual([
      {
        id: 7,
        titulo: 'Temperatura de agua fría por encima de 25 °C',
        responsable: 'Elodia Jara',
        hotelNombre: 'Hotel Yeso y Jaramago',
        seccion: 'LEGIONELLA',
        prioridad: 'CRITICAL',
        daysLate: 3
      }
    ])
    // Más vencidas primero, después más pendientes y después por nombre.
    expect(result.bySection.map((group) => group.label)).toEqual([
      'Cocina',
      'Piscina',
      'Almacén',
      'Habitaciones'
    ])
    expect(result.bySection[0]).toEqual({ key: 'COCINA', label: 'Cocina', total: 4, overdue: 3 })
    expect(result.byPriority).toEqual([
      { key: 'CRITICAL', label: 'Crítica', total: 0, overdue: 0 },
      { key: 'HIGH', label: 'Alta', total: 4, overdue: 2 },
      { key: 'MEDIUM', label: 'Media', total: 0, overdue: 0 },
      { key: 'LOW', label: 'Baja', total: 0, overdue: 0 }
    ])
    expect(result.byHotel).toEqual([
      { key: 4, label: 'Hotel Yeso y Jaramago', total: 3, overdue: 2 }
    ])
    expect(result.byResponsable).toEqual([
      { key: 'Elodia Jara', label: 'Elodia Jara', total: 2, overdue: 1 }
    ])
  })

  it('todayIso da la fecha local, no la de UTC', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 0, 30))

    expect(todayIso()).toBe('2026-01-01')
  })
})
