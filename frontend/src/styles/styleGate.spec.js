// @vitest-environment node
import { describe, expect, it } from 'vitest'
import stylelint from 'stylelint'
import config from '../../stylelint.config.js'

const STRICT = 'scale-unlimited/declaration-strict-value'
const BREAKPOINTS = 'media-feature-name-value-allowed-list'

async function lintVue(css) {
  return lint(`<template><div /></template><style>${css}</style>`, 'X.vue')
}

async function lint(code, codeFilename) {
  const { results } = await stylelint.lint({ code, codeFilename, config })
  return results[0].warnings
}

function byRule(warnings, rule) {
  return warnings.filter((warning) => warning.rule === rule)
}

describe('puerta de design system (stylelint)', () => {
  it('rechaza un color suelto en .vue', async () => {
    const warnings = await lintVue('.a{color:#64748b}')
    expect(byRule(warnings, STRICT).length).toBeGreaterThanOrEqual(1)
  })

  it('rechaza un color suelto en .css', async () => {
    const warnings = await lint('.a{color:#64748b}', 'X.css')
    expect(byRule(warnings, STRICT).length).toBeGreaterThanOrEqual(1)
  })

  it('rechaza un espaciado suelto', async () => {
    const warnings = await lintVue('.a{padding:12px}')
    expect(byRule(warnings, STRICT).length).toBeGreaterThanOrEqual(1)
  })

  it('rechaza un borde suelto', async () => {
    const warnings = await lintVue('.a{border:1px dashed #94a3b8}')
    expect(byRule(warnings, STRICT).length).toBeGreaterThanOrEqual(2)
  })

  it('rechaza una función con valores sueltos', async () => {
    const warnings = await lintVue('.a{width:min(420px,100%)}')
    expect(byRule(warnings, STRICT).length).toBeGreaterThanOrEqual(1)
  })

  it('rechaza un punto de corte que no es token', async () => {
    const warnings = await lintVue('@media (min-width: 700px){.a{margin:0}}')
    expect(byRule(warnings, BREAKPOINTS)).toHaveLength(1)
  })

  it('acepta tokens', async () => {
    const warnings = await lintVue(
      '.a{color:var(--p-text-color);padding:var(--app-space-3) var(--app-space-4);' +
        'border:var(--app-border-width) dashed var(--p-surface-400);' +
        'width:var(--app-width-narrow);max-width:100%}' +
        '@media (min-width: 48rem){.a{margin:0 auto}}'
    )
    expect(warnings).toEqual([])
  })
})
