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

// axe mide los colores tal como están en ese instante: un aviso que aparece con una animación
// daría un color-contrast falso. Se espera a las animaciones que acaban; las infinitas (un
// spinner) no acabarían nunca, y una cancelada rechaza su promesa, que aquí se ignora.
async function waitForFiniteAnimations(page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
        .map((animation) => animation.finished.catch(() => {}))
    )
  )
}

export async function expectNoSeriousA11yViolations(page) {
  await waitForFiniteAnimations(page)
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  const blocking = violations.filter((violation) => BLOCKING_IMPACTS.includes(violation.impact))
  const ids = blocking.map((violation) => violation.id).join(', ')
  expect(blocking, `Violaciones de accesibilidad graves o críticas: ${ids}`).toEqual([])
}
