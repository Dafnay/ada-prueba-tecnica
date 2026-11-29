import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

function sameQuery(a, b) {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}

// Filtros que viven en la URL: sobreviven a una recarga y se pueden compartir.
// parse convierte la query en filtros válidos y serialize hace lo contrario. Una URL con filtros
// no válidos se reemplaza por la limpia, y onChange llega ya con la URL limpia: al crearse y cada
// vez que los filtros cambian, solo mientras se está en la ruta en la que se creó.
export function useRouteFilters({ parse, serialize, onChange }) {
  const route = useRoute()
  const router = useRouter()
  const routeName = route.name

  const filters = computed(() => parse(route.query))

  function setFilter(key, value) {
    router.replace({ query: serialize({ ...filters.value, [key]: value }) })
  }

  function clearFilters() {
    router.replace({ query: {} })
  }

  watch(
    () => route.query,
    (query) => {
      if (route.name !== routeName) {
        return
      }
      const clean = serialize(parse(query))
      if (!sameQuery(query, clean)) {
        router.replace({ query: clean })
        return
      }
      onChange(filters.value)
    },
    { immediate: true }
  )

  return { filters, setFilter, clearFilters }
}
