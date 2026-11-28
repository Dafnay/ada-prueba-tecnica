import { expect, test } from '@playwright/test'
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations } from './support/guards.js'

test('la página de login carga y es accesible', async ({ page }) => {
  await page.goto('/login')

  await expect(page.getByText('ADA / Preverisk')).toBeVisible()
  const textColor = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--p-text-color').trim()
  )
  expect(textColor).not.toBe('')
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})
