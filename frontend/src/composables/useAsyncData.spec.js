import { describe, expect, it } from 'vitest'
import { useAsyncData } from './useAsyncData'

function deferred() {
  let resolve
  const promise = new Promise((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('useAsyncData', () => {
  it('solo guarda la última respuesta', async () => {
    const slow = deferred()
    const fast = deferred()
    const { data, loading, reload } = useAsyncData((value) => (value === 'lenta' ? slow : fast).promise)

    const first = reload('lenta')
    const second = reload('rápida')
    fast.resolve('la última')
    await second
    slow.resolve('la vieja')
    await first

    expect(data.value).toBe('la última')
    expect(loading.value).toBe(false)
  })
})
