import { describe, expect, it } from 'vitest'
import { getInitials } from './initials'

describe('getInitials', () => {
  it('toma la primera letra de nombre y apellido', () => {
    expect(getInitials('Aránzazu Pellicer')).toBe('AP')
    expect(getInitials('Idoia Cebrián')).toBe('IC')
  })

  it('se salta las partículas en minúscula', () => {
    expect(getInitials('María de los Ángeles Fernández')).toBe('MÁ')
  })
})
