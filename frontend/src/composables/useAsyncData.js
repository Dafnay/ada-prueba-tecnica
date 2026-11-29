import { ref } from 'vue'

// Una carga con su estado: los datos, si está en marcha y el error. Si se lanzan varias seguidas,
// solo la última escribe, así una respuesta lenta no pisa a una más reciente.
export function useAsyncData(fetcher) {
  const data = ref(null)
  const loading = ref(false)
  const error = ref(null)
  let lastRequest = 0

  async function reload(...args) {
    const request = ++lastRequest
    loading.value = true
    error.value = null
    try {
      const result = await fetcher(...args)
      if (request === lastRequest) {
        data.value = result
      }
    } catch (loadError) {
      if (request === lastRequest) {
        error.value = loadError
      }
    } finally {
      if (request === lastRequest) {
        loading.value = false
      }
    }
  }

  return { data, loading, error, reload }
}
