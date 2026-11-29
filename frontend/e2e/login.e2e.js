import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth.js'
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations } from './support/guards.js'

function pathnameOf(page) {
  return new URL(page.url()).pathname
}

test('entra con un usuario demo', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  await expect(page.getByText('Tu sesión ha caducado')).toHaveCount(0)
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)

  await loginAs(page, 'eneko.irigoyen')

  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()
  await expect(page.getByRole('banner')).toContainText('Eneko Irigoyen')
  expect(pathnameOf(page)).toBe('/')
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})

test('la sesión sobrevive a una recarga', async ({ page }) => {
  await loginAs(page, 'eneko.irigoyen')
  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()

  await page.reload()

  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()
})

test('cierra sesión', async ({ page }) => {
  await loginAs(page, 'aranzazu.pellicer')
  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()
  await expect(page.locator('header').getByText('Aránzazu Pellicer')).toBeVisible()
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)

  await page.getByRole('button', { name: 'Cerrar sesión' }).click()

  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  expect(pathnameOf(page)).toBe('/login')
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  expect(pathnameOf(page)).toBe('/login')
})

test('una sesión caducada lleva al login', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('sesion-caducada-puesta')) return
    sessionStorage.setItem('sesion-caducada-puesta', '1')
    localStorage.setItem('ada_token', 'token-caducado')
    localStorage.setItem('ada_username', 'eneko.irigoyen')
    localStorage.setItem('ada_display_name', 'Eneko Irigoyen')
    localStorage.setItem('ada_expires_at', String(Date.now() - 1000))
  })

  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  expect(pathnameOf(page)).toBe('/login')
  await expect(page.getByText('Tu sesión ha caducado. Vuelve a entrar.')).toBeVisible()
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
  const leftovers = await page.evaluate(() =>
    ['ada_token', 'ada_username', 'ada_display_name', 'ada_expires_at'].filter((key) =>
      localStorage.getItem(key)
    )
  )
  expect(leftovers).toEqual([])
})

test('credenciales incorrectas', async ({ page }) => {
  await loginAs(page, 'eneko.irigoyen', 'mala')

  await expect(page.getByRole('alert')).toContainText('Usuario o contraseña incorrectos')
  expect(pathnameOf(page)).toBe('/login')
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})
