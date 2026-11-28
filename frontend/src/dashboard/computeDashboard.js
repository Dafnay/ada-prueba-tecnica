// Calcula el cuadro de mando a partir de las NC del listado. Función pura: "hoy" llega como
// parámetro (AAAA-MM-DD) para que los tests fijen la fecha.

const DAY_MS = 24 * 60 * 60 * 1000
const DUE_SOON_DAYS = 6

// Las fechas de la API no llevan zona. Se leen como UTC para que un cambio de hora no reste
// ni sume una hora a las cuentas de días.
function toUtcMs(value) {
  return Date.parse(value.length === 10 ? `${value}T00:00:00Z` : `${value}Z`)
}

function daysBetween(from, to) {
  return (toUtcMs(to) - toUtcMs(from)) / DAY_MS
}

export function computeDashboard(issues, today) {
  const pending = issues.filter((issue) => issue.estado !== 'CLOSED')
  const closed = issues.filter((issue) => issue.estado === 'CLOSED')

  const closedOnTime = closed.filter((issue) => issue.closedAt.slice(0, 10) <= issue.dueDate)
  const daysToClose = closed.map((issue) => daysBetween(issue.openedAt, issue.closedAt))

  return {
    kpis: {
      pending: pending.length,
      open: pending.filter((issue) => issue.estado === 'OPEN').length,
      inProgress: pending.filter((issue) => issue.estado === 'IN_PROGRESS').length,
      overdue: pending.filter((issue) => issue.overdue).length,
      criticalOrHighPending: pending.filter((issue) =>
        ['CRITICAL', 'HIGH'].includes(issue.prioridad)
      ).length,
      dueSoon: pending.filter((issue) => {
        const daysLeft = daysBetween(today, issue.dueDate)
        return !issue.overdue && daysLeft >= 0 && daysLeft <= DUE_SOON_DAYS
      }).length,
      closed: closed.length,
      closedOnTimeRate: closed.length > 0 ? closedOnTime.length / closed.length : null,
      avgDaysToClose:
        daysToClose.length > 0
          ? daysToClose.reduce((sum, days) => sum + days, 0) / daysToClose.length
          : null
    }
  }
}
