import { fetchAllIssues, fetchIssueAggregates } from '../api/issues'
import { PRIORITY_LABELS, PRIORITY_ORDER, SECTION_LABELS, label } from '../constants/labels'
import { daysBetween } from './format'

// Orden de "Requiere atención": de la prioridad más alta a la más baja y, con la misma, de más a
// menos días de retraso (la fecha objetivo más antigua). La API desempata por id.
const ATTENTION_SORT = ['prioridad,desc', 'dueDate,asc']

// Fecha local del navegador en AAAA-MM-DD. No toISOString(): esa es la de UTC, y en España
// a medianoche y media todavía sería el día anterior.
export function todayIso() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// De más a menos vencidas; con empate, de más a menos pendientes, y con empate total, por nombre.
function byOverdueThenTotal(groups) {
  return [...groups].sort(
    (a, b) => b.overdue - a.overdue || b.total - a.total || a.label.localeCompare(b.label, 'es')
  )
}

// Por prioridad se sigue su orden natural, con las cuatro aunque alguna no tenga NC.
function byPriorityOrder(groups) {
  return PRIORITY_ORDER.map((priority) => {
    const group = groups.find((item) => item.prioridad === priority)
    return {
      key: priority,
      label: label(PRIORITY_LABELS, priority),
      total: group?.total ?? 0,
      overdue: group?.overdue ?? 0
    }
  })
}

function attentionRow(issue, today) {
  return {
    id: issue.id,
    titulo: issue.titulo,
    responsable: issue.responsable,
    hotelNombre: issue.hotelNombre,
    seccion: issue.seccion,
    prioridad: issue.prioridad,
    daysLate: daysBetween(issue.dueDate, today)
  }
}

// Las cifras y los desgloses los calcula la API (agregados); de las NC solo se piden las
// vencidas, ya ordenadas. Los filtros los aplica la API en las dos peticiones.
export async function loadDashboard(filters = {}, today = todayIso()) {
  const [aggregates, overdueIssues] = await Promise.all([
    fetchIssueAggregates(filters),
    fetchAllIssues({ ...filters, overdue: true, sort: ATTENTION_SORT })
  ])
  return {
    kpis: aggregates.kpis,
    attention: overdueIssues.map((issue) => attentionRow(issue, today)),
    byResponsable: byOverdueThenTotal(
      aggregates.byResponsable.map((group) => ({
        key: group.responsable,
        label: group.responsable,
        total: group.total,
        overdue: group.overdue
      }))
    ),
    bySection: byOverdueThenTotal(
      aggregates.bySection.map((group) => ({
        key: group.seccion,
        label: label(SECTION_LABELS, group.seccion),
        total: group.total,
        overdue: group.overdue
      }))
    ),
    byHotel: byOverdueThenTotal(
      aggregates.byHotel.map((group) => ({
        key: group.hotelId,
        label: group.hotelNombre,
        total: group.total,
        overdue: group.overdue
      }))
    ),
    byPriority: byPriorityOrder(aggregates.byPriority)
  }
}
