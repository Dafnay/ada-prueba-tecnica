import { describe, expect, it } from 'vitest'
import { safeRedirect } from './redirect'

describe('safeRedirect', () => {
  it('acepta una ruta interna', () => {
    expect(safeRedirect('/issues/3')).toBe('/issues/3')
  })

  it.each([
    ['//evil.com', 'una ruta con dos barras'],
    ['/\\evil.com', 'una ruta con barra invertida'],
    ['https://evil.com', 'una URL absoluta'],
    [undefined, 'nada'],
    [['/a'], 'un array de la query'],
    ['/\n/evil.com', 'una ruta con salto de línea'],
    ['/\t/evil.com', 'una ruta con tabulador'],
    ['/x\u0000', 'una ruta con un carácter nulo'],
    ['/x\u007f', 'una ruta con el carácter DEL']
  ])('rechaza %j (%s) y devuelve /', (value) => {
    expect(safeRedirect(value)).toBe('/')
  })
})
