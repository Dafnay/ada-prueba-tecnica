import http from './http'

const PAGE_SIZE = 500

// Todas las NC que cumplen los filtros. Pide la primera página y, si la API dice que hay más,
// el resto. Usa el totalPages de la respuesta: la API recorta en silencio un size mayor de 2000.
export async function fetchAllIssues(params = {}) {
  const first = await fetchPage(params, 0)
  const rest = []
  for (let page = 1; page < first.totalPages; page++) {
    rest.push(fetchPage(params, page))
  }
  const pages = [first, ...(await Promise.all(rest))]
  return pages.flatMap((page) => page.content)
}

async function fetchPage(params, page) {
  const response = await http.get('/api/issues', {
    params: { ...params, size: PAGE_SIZE, page },
    // Un array viaja como parámetro repetido (sort=a&sort=b), que es lo que entiende Spring.
    paramsSerializer: { indexes: null }
  })
  return response.data
}

// Cifras clave y desgloses del cuadro de mando, calculados por la API con los mismos filtros
// que el listado.
export async function fetchIssueAggregates(filters = {}) {
  const response = await http.get('/api/issues/aggregates', { params: filters })
  return response.data
}

// Una NC con su historial de estados.
export async function fetchIssue(id) {
  const response = await http.get(`/api/issues/${id}`)
  return response.data
}

// Pasa la NC al estado indicado. Devuelve la NC ya actualizada, con la fila nueva del historial.
export async function changeIssueStatus(id, status, comentario) {
  const response = await http.patch(`/api/issues/${id}/status`, { status, comentario })
  return response.data
}
