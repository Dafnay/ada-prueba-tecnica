import { expect, test } from '@playwright/test'
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations } from './support/guards.js'

async function loginAs(page, username, password = 'password') {
  await page.goto('/login')
  await page.getByLabel('Usuario').fill(username)
  await page.getByLabel('Contraseña').fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

function pathnameOf(page) {
  return new URL(page.url()).pathname
}

test('entra con un usuario demo', async ({ page }) => {
  await page.goto('/login')
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)

  await loginAs(page, 'eneko.irigoyen')

  await expect(page.getByText('Hola, Eneko Irigoyen')).toBeVisible()
  expect(pathnameOf(page)).toBe('/')
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})

test('la sesión sobrevive a una recarga', async ({ page }) => {
  await loginAs(page, 'eneko.irigoyen')
  await expect(page.getByText('Hola, Eneko Irigoyen')).toBeVisible()

  await page.reload()

  await expect(page.getByText('Hola, Eneko Irigoyen')).toBeVisible()
})
