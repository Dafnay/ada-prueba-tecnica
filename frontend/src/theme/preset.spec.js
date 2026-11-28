import { describe, expect, it } from 'vitest'
import { AppPreset } from './preset'

describe('AppPreset', () => {
  it('el primario del preset es sky', () => {
    expect(AppPreset.semantic.primary[500]).toBe('{sky.500}')
    expect(AppPreset.semantic.primary[50]).toBe('{sky.50}')
  })
})
