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

test('mide el contraste cuando han acabado las animaciones', async ({ page }) => {
  // El texto empieza casi invisible (#ddd sobre blanco) y acaba en negro, como un aviso que
  // aparece con una animación: medido a mitad de camino daría un falso color-contrast.
  await page.setContent(
    '<html lang="es"><head><title>t</title><style>' +
      '@keyframes aparece { from { color: #ddd } to { color: #000 } }' +
      'p { color: #000; animation: aparece 1s linear }' +
      '</style></head><body><main><p>Aviso</p></main></body></html>'
  )

  await expectNoSeriousA11yViolations(page)
})

test('no espera a las animaciones infinitas', async ({ page }) => {
  await page.setContent(
    '<html lang="es"><head><title>t</title><style>' +
      '@keyframes gira { to { transform: rotate(360deg) } }' +
      'span { display: inline-block; animation: gira 1s linear infinite }' +
      '</style></head><body><main><span>Cargando</span></main></body></html>'
  )

  await expectNoSeriousA11yViolations(page)
})

test('no falla si una animación se cancela mientras espera', async ({ page }) => {
  // Al quitar un elemento animado del DOM su animación se cancela y su promesa finished rechaza.
  await page.setContent(
    '<html lang="es"><head><title>t</title><style>' +
      '@keyframes aparece { from { opacity: 0 } to { opacity: 1 } }' +
      'p { animation: aparece 2s linear }' +
      '</style></head><body><main><p>Aviso</p></main>' +
      '<script>setTimeout(() => document.querySelector("p").remove(), 200)</script>' +
      '</body></html>'
  )

  await expectNoSeriousA11yViolations(page)
})
