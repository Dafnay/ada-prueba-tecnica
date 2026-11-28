import { expect, test } from '@playwright/test'
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations } from './support/guards.js'

test('detecta scroll horizontal', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'El scroll horizontal se comprueba en móvil')
  await page.setContent(
    '<html lang="es"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
      '<body><div style="width:1000px">x</div></body></html>'
  )

  await expect(expectNoHorizontalScroll(page)).rejects.toThrow()
})

test('detecta un fallo grave de accesibilidad', async ({ page }) => {
  await page.setContent(
    '<html lang="es"><head><title>t</title></head><body><main><img src="x.png"></main></body></html>'
  )

  await expect(expectNoSeriousA11yViolations(page)).rejects.toThrow(/image-alt/)
})
