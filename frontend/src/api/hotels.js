import http from './http'

export async function fetchHotels() {
  const response = await http.get('/api/hotels')
  return response.data
}
