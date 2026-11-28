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

  it('sin palabras en mayúscula, la primera letra de la primera palabra', () => {
    expect(getInitials('  eneko   irigoyen ')).toBe('E')
  })

  it('con una sola palabra, una letra', () => {
    expect(getInitials('Cher')).toBe('C')
  })

  it('sin nombre, nada', () => {
    expect(getInitials('')).toBe('')
    expect(getInitials('   ')).toBe('')
    expect(getInitials(null)).toBe('')
    expect(getInitials(undefined)).toBe('')
  })
})
