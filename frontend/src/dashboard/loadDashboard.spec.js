import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import process from 'node:process'
import { fetchAllIssues } from '../api/issues'
import { computeDashboard } from './computeDashboard'
import { loadDashboard, todayIso } from './loadDashboard'

vi.mock('../api/issues', () => ({ fetchAllIssues: vi.fn() }))

// Con el día del test (10 de enero) vence en 2 días; con el de hoy, no: así se nota si se
// ignora el día que recibe.
const ISSUES = [
  {
    id: 1,
    estado: 'OPEN',
    prioridad: 'HIGH',
    overdue: false,
    dueDate: '2026-01-12',
    openedAt: '2026-01-01T10:00:00',
    closedAt: null
  }
]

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

  it('pasa los filtros a la carga y devuelve el cálculo con el día recibido', async () => {
    fetchAllIssues.mockResolvedValue(ISSUES)

    const result = await loadDashboard({ section: 'COCINA' }, '2026-01-10')

    expect(fetchAllIssues).toHaveBeenCalledWith({ section: 'COCINA' })
    expect(result).toEqual(computeDashboard(ISSUES, '2026-01-10'))
    expect(result.kpis.dueSoon).toBe(1)
  })

  it('todayIso da la fecha local, no la de UTC', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 0, 30))

    expect(todayIso()).toBe('2026-01-01')
  })
})
