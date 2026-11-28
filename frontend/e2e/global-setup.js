const API_DOCS_URL = 'http://localhost:8080/v3/api-docs'
const API_DOWN_MESSAGE =
  'La API no responde en http://localhost:8080: levántala con docker compose --profile api up --build -d api'

export default async function globalSetup() {
  let response
  try {
    response = await fetch(API_DOCS_URL)
  } catch {
    throw new Error(API_DOWN_MESSAGE)
  }
  if (response.status !== 200) {
    throw new Error(API_DOWN_MESSAGE)
  }
}
