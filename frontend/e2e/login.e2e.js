import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth.js'
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations } from './support/guards.js'

function pathnameOf(page) {
  return new URL(page.url()).pathname
}

async function expectSingleLine(page) {
  const header = page.getByRole('banner')
  const boxes = await Promise.all([
    header.getByText('ADA · Gestión de NC').boundingBox(),
    header.locator('.layout__user').boundingBox(),
    header.getByRole('button', { name: 'Cerrar sesión' }).boundingBox()
  ])
  const centers = boxes.map((box) => box.y + box.height / 2)
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(4)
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

test('una ruta privada sin sesión lleva al login', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  const url = new URL(page.url())
  expect(url.pathname).toBe('/login')
  expect(url.searchParams.get('redirect')).toBe('/')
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

test('un nombre muy largo se recorta y no desborda la cabecera', async ({ page }, testInfo) => {
  const longName = 'María de los Ángeles Fernández-Villaverde Zubizarreta de la Concepción'
  if (testInfo.project.name === 'desktop') {
    // Un escritorio estrecho: el nombre se ve, pero no cabe entero.
    await page.setViewportSize({ width: 800, height: 600 })
  }
  await page.addInitScript((name) => {
    localStorage.setItem('ada_token', 'token-de-prueba')
    localStorage.setItem('ada_username', 'larga')
    localStorage.setItem('ada_display_name', name)
    localStorage.setItem('ada_expires_at', String(Date.now() + 60000))
  }, longName)
  // El token es falso: el cuadro de mando recibe datos vacíos en vez de un 401 de la API.
  // Por pathname exacto: un glob como **/api/issues** también atraparía el módulo de Vite
  // /src/api/issues.js.
  await page.route((url) => url.pathname === '/api/issues', (route) =>
    route.fulfill({
      json: { content: [], page: 0, size: 500, totalElements: 0, totalPages: 0, first: true, last: true }
    })
  )
  await page.route((url) => url.pathname === '/api/hotels', (route) => route.fulfill({ json: [] }))

  await page.goto('/')

  const header = page.getByRole('banner')
  await expect(header.getByText(longName)).toBeAttached()
  await expectNoHorizontalScroll(page)
  await expectSingleLine(page)
  if (testInfo.project.name === 'desktop') {
    const name = header.getByText(longName)
    await expect(name).toBeVisible()
    const truncated = await name.evaluate((el) => el.scrollWidth > el.clientWidth)
    expect(truncated).toBe(true)
    await expect(name).toHaveCSS('text-overflow', 'ellipsis')
    // Lo que se recorta es el nombre: el texto del botón no se parte en dos líneas.
    const buttonLines = await header
      .getByRole('button', { name: 'Cerrar sesión' })
      .locator('.p-button-label')
      .evaluate((el) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
      })
    expect(buttonLines).toBe(1)
  } else {
    await expect(header.locator('.layout__avatar')).toHaveText('MÁ')
  }
})

test('en móvil la cabecera cabe en una línea con las iniciales', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Las iniciales solo se ven en móvil')
  await loginAs(page, 'aranzazu.pellicer')
  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()

  const header = page.getByRole('banner')
  await expect(header.locator('.layout__avatar')).toBeVisible()
  await expect(header.locator('.layout__avatar')).toHaveText('AP')
  await expectSingleLine(page)
  // El nombre oculto no deja hueco: las iniciales van junto al botón.
  const avatarBox = await header.locator('.layout__avatar').boundingBox()
  const buttonBox = await header.getByRole('button', { name: 'Cerrar sesión' }).boundingBox()
  expect(buttonBox.x - (avatarBox.x + avatarBox.width)).toBeLessThan(16)
  // El nombre completo sigue en la cabecera para los lectores de pantalla.
  await expect(header).toContainText('Aránzazu Pellicer')
  const nameHidden = await header
    .getByText('Aránzazu Pellicer', { exact: true })
    .evaluate((el) => getComputedStyle(el).clipPath)
  expect(nameHidden).toBe('inset(50%)')
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})

test('en escritorio la cabecera muestra el nombre y no las iniciales', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'En móvil se ven las iniciales')
  await loginAs(page, 'aranzazu.pellicer')

  const header = page.getByRole('banner')
  await expect(header.getByText('Aránzazu Pellicer', { exact: true })).toBeVisible()
  await expect(header.locator('.layout__avatar')).toBeHidden()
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

test('campos vacíos', async ({ page }) => {
  await page.goto('/login')
  const loginRequests = []
  page.on('request', (request) => {
    if (request.url().includes('/api/auth/login')) loginRequests.push(request.url())
  })

  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByText('Introduce tu usuario')).toBeVisible()
  await expect(page.getByText('Introduce tu contraseña')).toBeVisible()
  expect(loginRequests).toEqual([])
})
