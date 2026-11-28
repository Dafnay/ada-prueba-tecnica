import { expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const BLOCKING_IMPACTS = ['serious', 'critical']

export async function expectNoHorizontalScroll(page) {
  // clientWidth y no innerWidth: en un móvil (isMobile) Chromium agranda
  // innerWidth hasta el ancho del contenido y la comparación nunca fallaría.
  const fits = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
  )
  expect(fits, 'La página no debe tener scroll horizontal').toBe(true)
}

export async function expectNoSeriousA11yViolations(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  const blocking = violations.filter((violation) => BLOCKING_IMPACTS.includes(violation.impact))
  const ids = blocking.map((violation) => violation.id).join(', ')
  expect(blocking, `Violaciones de accesibilidad graves o críticas: ${ids}`).toEqual([])
}
