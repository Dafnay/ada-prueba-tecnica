import { computed } from 'vue'
import { getErrorMessage } from '../api/errors'
import { filtersFromQuery, queryFromFilters } from '../dashboard/filters'
import { loadDashboard } from '../dashboard/loadDashboard'
import { useAsyncData } from './useAsyncData'
import { useRouteFilters } from './useRouteFilters'

// El cuadro de mando: sus datos, cargados con los filtros de la URL cada vez que cambian.
export function useDashboard() {
  const { data, loading, error: loadError, reload: load } = useAsyncData(loadDashboard)

  const { filters, setFilter, clearFilters } = useRouteFilters({
    parse: filtersFromQuery,
    serialize: queryFromFilters,
    onChange: load
  })

  // Hasta que llega la primera respuesta la pantalla está cargando, también mientras se limpia una
  // URL con filtros no válidos.
  const busy = computed(() => loading.value || (!data.value && !loadError.value))

  const error = computed(() => (loadError.value ? getErrorMessage(loadError.value) : null))

  function reload() {
    load(filters.value)
  }

  return { data, busy, error, filters, setFilter, clearFilters, reload }
}
