import { fetchAllIssues } from '../api/issues'
import { computeDashboard } from './computeDashboard'

// Fecha local del navegador en AAAA-MM-DD. No toISOString(): esa es la de UTC, y en España
// a medianoche y media todavía sería el día anterior.
export function todayIso() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// Los filtros los aplica la API. La fase de agregados podrá cambiar lo de dentro manteniendo
// la misma forma de respuesta.
export async function loadDashboard(filters = {}, today = todayIso()) {
  return computeDashboard(await fetchAllIssues(filters), today)
}
