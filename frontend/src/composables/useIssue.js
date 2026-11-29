import { computed, toValue, watch } from 'vue'
import { getErrorMessage } from '../api/errors'
import { fetchIssue } from '../api/issues'
import { useAsyncData } from './useAsyncData'

const VALID_ID = /^[1-9]\d*$/
const INVALID_ID_MESSAGE = 'El identificador de la NC no es válido'
const NOT_FOUND = 404

// Una NC por su id de la ruta. Se vuelve a pedir si el id cambia, y issue se puede asignar desde
// fuera para pintar la NC que devuelve un cambio de estado.
export function useIssue(id) {
  const { data: issue, loading, error: loadError, reload: load } = useAsyncData(fetchIssue)

  const invalidId = computed(() => !VALID_ID.test(toValue(id)))

  // Un id mal escrito o una NC que no existe no mejoran al repetir la petición: sin "Reintentar".
  const error = computed(() => {
    if (invalidId.value) {
      return { message: INVALID_ID_MESSAGE, retry: false }
    }
    if (!loadError.value) {
      return null
    }
    return {
      message: getErrorMessage(loadError.value),
      retry: loadError.value?.response?.status !== NOT_FOUND
    }
  })

  function reload() {
    if (!invalidId.value) {
      load(Number(toValue(id)))
    }
  }

  watch(() => toValue(id), reload, { immediate: true })

  return { issue, loading, error, reload }
}
