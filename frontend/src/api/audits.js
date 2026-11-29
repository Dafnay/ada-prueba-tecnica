import http from './http'

const PAGE_SIZE = 100

// Las auditorías se consultan por hotel: la de una NC se busca entre las de su hotel.
export async function fetchAudit(hotelId, auditId) {
  const response = await http.get('/api/audits', { params: { hotelId, size: PAGE_SIZE } })
  return response.data.content.find((audit) => audit.id === auditId) ?? null
}
