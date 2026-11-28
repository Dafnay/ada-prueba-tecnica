import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import process from 'node:process'
import { computeDashboard } from './computeDashboard'

const TODAY = '2026-11-28'

let nextId = 1
function issue(overrides = {}) {
  return {
    id: nextId++,
    titulo: 'NC',
    hotelId: 1,
    hotelNombre: 'Hotel Uno',
    seccion: 'COCINA',
    prioridad: 'MEDIUM',
    estado: 'OPEN',
    responsable: 'Ana Ruiz',
    openedAt: '2026-11-01T10:00:00',
    dueDate: '2026-12-31',
    closedAt: null,
    overdue: false,
    ...overrides
  }
}

function closed(openedAt, closedAt, dueDate = '2026-12-31') {
  return issue({ estado: 'CLOSED', openedAt, closedAt, dueDate })
}

describe('computeDashboard: cifras clave', () => {
  const originalTz = process.env.TZ

  // En Madrid cambia la hora: así un cálculo con hora local se nota también donde no cambia (CI).
  beforeAll(() => {
    process.env.TZ = 'Europe/Madrid'
  })

  afterAll(() => {
    process.env.TZ = originalTz
  })

  it('cuenta las NC por estado', () => {
    const { kpis } = computeDashboard(
      [
        issue({ estado: 'OPEN' }),
        issue({ estado: 'OPEN' }),
        issue({ estado: 'IN_PROGRESS' }),
        closed('2026-11-01T10:00:00', '2026-11-05T10:00:00')
      ],
      TODAY
    )

    expect(kpis).toMatchObject({ pending: 3, open: 2, inProgress: 1, closed: 1 })
  })

  it('las vencidas son las pendientes con overdue de la API', () => {
    const { kpis } = computeDashboard(
      [
        issue({ overdue: true }),
        issue({ estado: 'IN_PROGRESS', overdue: true }),
        issue({ overdue: false, dueDate: '2026-11-01' })
      ],
      TODAY
    )

    expect(kpis.overdue).toBe(2)
  })

  it('las críticas y altas pendientes no cuentan las cerradas', () => {
    const { kpis } = computeDashboard(
      [
        issue({ prioridad: 'CRITICAL' }),
        issue({ prioridad: 'HIGH', estado: 'IN_PROGRESS' }),
        issue({ prioridad: 'MEDIUM' }),
        { ...closed('2026-11-01T10:00:00', '2026-11-02T10:00:00'), prioridad: 'CRITICAL' }
      ],
      TODAY
    )

    expect(kpis.criticalOrHighPending).toBe(2)
  })

  it('vencen pronto las no vencidas con fecha objetivo de hoy a hoy + 6', () => {
    const { kpis } = computeDashboard(
      [
        issue({ dueDate: '2026-11-28' }),
        issue({ dueDate: '2026-12-04' }),
        issue({ dueDate: '2026-12-05' }),
        // Vencida para la API (que ya va por el día siguiente), aunque para el navegador sea hoy.
        issue({ dueDate: '2026-11-28', overdue: true }),
        // Ayer para el navegador, aunque la API (en UTC) aún no la dé por vencida.
        issue({ dueDate: '2026-11-27', overdue: false }),
        { ...closed('2026-11-01T10:00:00', '2026-11-02T10:00:00'), dueDate: '2026-11-30' }
      ],
      TODAY
    )

    expect(kpis.dueSoon).toBe(2)
  })

  it('cerrada en plazo si se cierra el mismo día de la fecha objetivo o antes', () => {
    const onTime = closed('2026-11-01T10:00:00', '2026-11-10T23:59:00', '2026-11-10')
    const late = closed('2026-11-01T10:00:00', '2026-11-11T00:01:00', '2026-11-10')

    expect(computeDashboard([onTime], TODAY).kpis.closedOnTimeRate).toBe(1)
    expect(computeDashboard([late], TODAY).kpis.closedOnTimeRate).toBe(0)
    expect(computeDashboard([onTime, late], TODAY).kpis.closedOnTimeRate).toBe(0.5)
  })

  it('los días hasta el cierre cuentan también las horas', () => {
    const { kpis } = computeDashboard(
      [closed('2026-11-01T10:00:00', '2026-11-02T22:00:00')],
      TODAY
    )

    expect(kpis.avgDaysToClose).toBe(1.5)
  })

  it('los días medios hasta el cierre son la media de las cerradas', () => {
    const { kpis } = computeDashboard(
      [
        closed('2026-11-01T10:00:00', '2026-11-11T10:00:00'),
        closed('2026-11-01T10:00:00', '2026-11-06T10:00:00'),
        issue()
      ],
      TODAY
    )

    expect(kpis.avgDaysToClose).toBe(7.5)
  })

  it('el cambio de hora no resta una hora a los días hasta el cierre', () => {
    // El 25 de octubre de 2026 cambia la hora en España: leídas como hora local, saldrían 0,96.
    const { kpis } = computeDashboard(
      [closed('2026-10-24T12:00:00', '2026-10-25T12:00:00')],
      TODAY
    )

    expect(kpis.avgDaysToClose).toBe(1)
  })

  it('sin NC da ceros y sin datos de cierre', () => {
    expect(computeDashboard([], TODAY).kpis).toEqual({
      pending: 0,
      open: 0,
      inProgress: 0,
      overdue: 0,
      criticalOrHighPending: 0,
      dueSoon: 0,
      closed: 0,
      closedOnTimeRate: null,
      avgDaysToClose: null
    })
  })
})

describe('computeDashboard: requiere atención', () => {
  it('calcula los días de retraso desde la fecha objetivo', () => {
    const late = issue({
      prioridad: 'HIGH',
      overdue: true,
      dueDate: '2026-11-18',
      titulo: 'Grifo roto',
      responsable: 'Ana Ruiz',
      hotelNombre: 'Hotel Uno',
      seccion: 'COCINA'
    })

    expect(computeDashboard([late], TODAY).attention).toEqual([
      {
        id: late.id,
        titulo: 'Grifo roto',
        responsable: 'Ana Ruiz',
        hotelNombre: 'Hotel Uno',
        seccion: 'COCINA',
        prioridad: 'HIGH',
        daysLate: 10
      }
    ])
  })

  it('ordena por prioridad, después por días de retraso y después por id', () => {
    const highOld = issue({ prioridad: 'HIGH', overdue: true, dueDate: '2026-10-29' })
    const criticalNew = issue({ prioridad: 'CRITICAL', overdue: true, dueDate: '2026-11-26' })
    const highNew = issue({ prioridad: 'HIGH', overdue: true, dueDate: '2026-11-26' })
    const highNewTwin = issue({ prioridad: 'HIGH', overdue: true, dueDate: '2026-11-26' })
    const low = issue({ prioridad: 'LOW', overdue: true, dueDate: '2026-01-01' })

    const ids = computeDashboard([low, highNewTwin, highNew, highOld, criticalNew], TODAY).attention.map(
      (item) => item.id
    )

    expect(ids).toEqual([criticalNew.id, highOld.id, highNew.id, highNewTwin.id, low.id])
  })

  it('solo entran las pendientes vencidas', () => {
    const notOverdue = issue({ overdue: false })
    const closedOne = {
      ...closed('2026-11-01T10:00:00', '2026-11-20T10:00:00', '2026-11-10'),
      overdue: false
    }

    expect(computeDashboard([notOverdue, closedOne], TODAY).attention).toEqual([])
  })
})

describe('computeDashboard: desglose', () => {
  it('agrupa las pendientes y ordena por vencidas, después por pendientes y después por nombre', () => {
    // Llegan desordenadas a propósito, para que el orden lo ponga el cálculo y no la entrada.
    const issues = [
      issue({ responsable: 'Abel', overdue: true }),
      issue({ responsable: 'Carla', overdue: true }),
      issue({ responsable: 'Carla' }),
      issue({ responsable: 'Carla' }),
      issue({ responsable: 'Ana', overdue: true, seccion: 'SEGURIDAD', hotelNombre: 'Hotel Uno' }),
      issue({ responsable: 'Ana', seccion: 'SEGURIDAD', hotelNombre: 'Hotel Uno' }),
      issue({ responsable: 'Ana', seccion: 'COCINA', hotelId: 2, hotelNombre: 'Hotel Dos' }),
      issue({ responsable: 'Bea', overdue: true }),
      issue({ responsable: 'Bea', overdue: true }),
      { ...closed('2026-11-01T10:00:00', '2026-11-02T10:00:00'), responsable: 'Dani' }
    ]

    const result = computeDashboard(issues, TODAY)

    expect(result.byResponsable.map(({ label, total, overdue }) => [label, total, overdue])).toEqual([
      ['Bea', 2, 2],
      ['Ana', 3, 1],
      ['Carla', 3, 1],
      ['Abel', 1, 1]
    ])
    expect(result.bySection[0]).toEqual({ key: 'COCINA', label: 'Cocina', total: 7, overdue: 4 })
    expect(result.bySection[1]).toMatchObject({ key: 'SEGURIDAD', label: 'Seguridad', total: 2 })
    expect(result.byHotel.map((item) => item.label)).toEqual(['Hotel Uno', 'Hotel Dos'])
  })

  it('por prioridad trae las cuatro en su orden aunque alguna esté a 0', () => {
    const { byPriority } = computeDashboard(
      [issue({ prioridad: 'HIGH', overdue: true }), issue({ prioridad: 'CRITICAL' })],
      TODAY
    )

    expect(byPriority).toEqual([
      { key: 'CRITICAL', label: 'Crítica', total: 1, overdue: 0 },
      { key: 'HIGH', label: 'Alta', total: 1, overdue: 1 },
      { key: 'MEDIUM', label: 'Media', total: 0, overdue: 0 },
      { key: 'LOW', label: 'Baja', total: 0, overdue: 0 }
    ])
  })
})
