import { describe, expect, it } from 'vitest'
import { AppPreset } from './preset'

describe('AppPreset', () => {
  it('el primario del preset es sky', () => {
    expect(AppPreset.semantic.primary[500]).toBe('{sky.500}')
    expect(AppPreset.semantic.primary[50]).toBe('{sky.50}')
  })

  it('el primario del tema claro es el tono 700 con texto blanco, para el contraste AA', () => {
    const primary = AppPreset.semantic.colorScheme.light.primary

    expect(primary.color).toBe('{primary.700}')
    expect(primary.contrastColor).toBe('{surface.0}')
    expect(primary.hoverColor).toBe('{primary.800}')
    expect(primary.activeColor).toBe('{primary.900}')
  })

  it('los avisos warn y error del tema claro usan tonos oscuros, para el contraste AA', () => {
    const { warn, error } = AppPreset.components.message.colorScheme.light

    expect(warn.color).toBe('{yellow.800}')
    expect(warn.simple.color).toBe('{yellow.800}')
    expect(warn.outlined.color).toBe('{yellow.800}')
    expect(warn.outlined.borderColor).toBe('{yellow.800}')
    expect(error.color).toBe('{red.700}')
    expect(error.simple.color).toBe('{red.700}')
    expect(error.outlined.color).toBe('{red.700}')
    expect(error.outlined.borderColor).toBe('{red.700}')
  })
})
