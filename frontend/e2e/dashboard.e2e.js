import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth.js'
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations } from './support/guards.js'

const KPI_LABELS = [
  'Pendientes',
  'Vencidas',
  'Críticas y altas pendientes',
  'Vencen en 7 días',
  'Cerradas en plazo',
  'Días medios hasta el cierre'
]

const RAW_ENUMS =
  /\b(OPEN|IN_PROGRESS|CLOSED|LOW|MEDIUM|HIGH|CRITICAL|COCINA|HABITACIONES|PISCINA|SEGURIDAD|LEGIONELLA|ALMACEN)\b/

function kpiCard(page, label) {
  return page.locator('.kpi').filter({ has: page.getByText(label, { exact: true }) })
}

async function openDashboard(page) {
  await loginAs(page, 'eneko.irigoyen')
  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()
  await expect(kpiCard(page, 'Pendientes')).toBeVisible()
}

test('el cuadro de mando muestra las cifras clave', async ({ page }) => {
  await openDashboard(page)

  for (const label of KPI_LABELS) {
    await expect(kpiCard(page, label)).toBeVisible()
  }
  // Sin cifras fijas (el seed cambia con el día): las pendientes son las abiertas más las en curso.
  const pending = Number(await kpiCard(page, 'Pendientes').locator('.kpi__value').innerText())
  const detail = await kpiCard(page, 'Pendientes').locator('.kpi__detail').innerText()
  const [, open, inProgress] = detail.match(/^(\d+) abiertas? · (\d+) en curso$/)
  expect(pending).toBe(Number(open) + Number(inProgress))
  await expect(page.locator('section[aria-busy="true"]')).toHaveCount(0)
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})

test('no se ven enums crudos', async ({ page }) => {
  await openDashboard(page)

  // innerText y no textContent: textContent junta las celdas sin separador ("MayoCRITICAL280")
  // y la regex, con \b, no vería el enum.
  await expect(page.locator('.dashboard__attention tbody tr').first()).toBeVisible()
  const text = await page.locator('main').innerText()
  expect(text).not.toMatch(RAW_ENUMS)
})

test('requiere atención enlaza al detalle', async ({ page }) => {
  await openDashboard(page)

  const attention = page.locator('.dashboard__attention')
  const rows = attention.locator('tbody tr')
  await expect(rows.first()).toBeVisible()
  await expect(attention.getByRole('button', { name: 'Página siguiente' })).toBeVisible()

  const firstLink = rows.first().getByRole('link')
  const href = await firstLink.getAttribute('href')
  await firstLink.click()

  const pathname = new URL(page.url()).pathname
  expect(pathname).toMatch(/^\/issues\/\d+$/)
  expect(pathname).toBe(href)
  const id = pathname.split('/').pop()
  await expect(page.getByRole('heading', { name: `NC ${id}` })).toBeVisible()
  await expectNoSeriousA11yViolations(page)

  await page.getByRole('link', { name: 'Volver al cuadro de mando' }).click()
  expect(new URL(page.url()).pathname).toBe('/')
  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()
})

test('requiere atención oculta hotel y sección solo en el móvil', async ({ page }, testInfo) => {
  await openDashboard(page)

  const attention = page.locator('.dashboard__attention')
  await expect(attention.locator('tbody tr').first()).toBeVisible()
  const hotel = attention.getByRole('columnheader', { name: 'Hotel' })
  const section = attention.getByRole('columnheader', { name: 'Sección' })
  if (testInfo.project.name === 'mobile') {
    await expect(hotel).toBeHidden()
    await expect(section).toBeHidden()
  } else {
    await expect(hotel).toBeVisible()
    await expect(section).toBeVisible()
  }
  await expect(attention.getByRole('columnheader', { name: 'Retraso' })).toBeVisible()
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})

// Solo los elementos visibles: uno oculto con display: none da top 0 y no ocupa línea.
async function topsOf(locator) {
  return locator.evaluateAll((elements) =>
    elements
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 0)
      .map((rect) => Math.round(rect.top))
  )
}

// Tarjetas en filas de `perRow`: cada fila con la misma altura de tarjeta y de cifra.
async function expectCardsInRowsOf(page, perRow) {
  const cardTops = await topsOf(page.locator('.kpi'))
  const valueTops = await topsOf(page.locator('.kpi__value'))
  for (let start = 0; start < cardTops.length; start += perRow) {
    expect(new Set(cardTops.slice(start, start + perRow)).size).toBe(1)
    expect(new Set(valueTops.slice(start, start + perRow)).size).toBe(1)
  }
  expect(cardTops[perRow]).toBeGreaterThan(cardTops[0])
}

test('en escritorio las tarjetas van de dos en dos a la derecha y la tabla cabe sin scroll', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'La disposición en columnas es de escritorio')
  await page.setViewportSize({ width: 1420, height: 800 })
  await openDashboard(page)
  const attention = page.locator('.dashboard__attention')
  await expect(attention.locator('tbody tr').first()).toBeVisible()

  await expectCardsInRowsOf(page, 2)
  const attentionBox = await attention.boundingBox()
  const summaryBox = await page.locator('.dashboard__summary').boundingBox()
  expect(summaryBox.x).toBeGreaterThan(attentionBox.x + attentionBox.width)
  // Los dos encabezados en la misma línea, y la tabla y las tarjetas empiezan a la misma altura.
  const [summaryTitle, attentionTitle] = await topsOf(page.locator('#summary-title, #attention-title'))
  expect(Math.abs(summaryTitle - attentionTitle)).toBeLessThan(4)
  const [cardsTop] = await topsOf(page.locator('.dashboard__kpis'))
  const [tableTop] = await topsOf(attention.locator('.p-datatable'))
  expect(Math.abs(cardsTop - tableTop)).toBeLessThan(4)

  // Las 10 filas y el paginador, dentro de la ventana sin hacer scroll.
  const rows = attention.locator('tbody tr')
  await expect(rows).toHaveCount(10)
  const paginator = await attention.locator('.p-paginator').boundingBox()
  expect(paginator.y + paginator.height).toBeLessThanOrEqual(800)
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})

test('en tablet y en el móvil las tarjetas van encima de la tabla', async ({ page }, testInfo) => {
  const tablet = testInfo.project.name === 'desktop'
  if (tablet) {
    await page.setViewportSize({ width: 900, height: 800 })
  }
  await openDashboard(page)
  const attention = page.locator('.dashboard__attention')
  await expect(attention.locator('tbody tr').first()).toBeVisible()

  await expectCardsInRowsOf(page, tablet ? 3 : 2)
  const table = await attention.boundingBox()
  const cards = await page.locator('.dashboard__kpis').boundingBox()
  expect(table.y).toBeGreaterThan(cards.y + cards.height)
  await expectNoHorizontalScroll(page)
})

test('el retraso no se parte y el paginador cabe en una línea', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'desktop') {
    // Ancho de tablet, donde la tabla todavía enseña las cinco columnas.
    await page.setViewportSize({ width: 900, height: 800 })
  }
  await openDashboard(page)
  const attention = page.locator('.dashboard__attention')
  await expect(attention.locator('tbody tr').first()).toBeVisible()

  const delayLines = await attention.locator('tbody tr td:nth-child(3)').evaluateAll((cells) =>
    cells.map((cell) => {
      const range = document.createRange()
      range.selectNodeContents(cell)
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
    })
  )
  expect(delayLines.every((lines) => lines === 1)).toBe(true)

  const paginatorTops = await topsOf(attention.locator('.p-paginator button'))
  expect(Math.max(...paginatorTops) - Math.min(...paginatorTops)).toBeLessThan(4)
  await expectNoHorizontalScroll(page)
})

test('los enlaces de la tabla usan el color primario del tema', async ({ page }) => {
  await openDashboard(page)

  const [linkColor, primaryColor] = await page.evaluate(() => {
    const link = document.querySelector('.dashboard__attention tbody a')
    const probe = document.createElement('span')
    probe.style.color = 'var(--p-primary-color)'
    document.body.append(probe)
    const colors = [getComputedStyle(link).color, getComputedStyle(probe).color]
    probe.remove()
    return colors
  })
  expect(linkColor).toBe(primaryColor)
})

test('el desglose se lee como texto y cambia de pestaña', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') {
    // 320 px: el ancho mínimo de reflow de WCAG, y la pestaña con los nombres más largos.
    await page.setViewportSize({ width: 320, height: 780 })
  }
  await openDashboard(page)
  const breakdown = page.locator('.dashboard__breakdown')
  const responsable = breakdown.getByRole('tab', { name: 'Responsable' })
  const hotel = breakdown.getByRole('tab', { name: 'Hotel' })
  await expect(responsable).toHaveAttribute('aria-selected', 'true')

  const panel = breakdown.getByRole('tabpanel')
  await expect(panel.locator('tbody tr').first()).toBeVisible()
  await expect(panel.getByRole('columnheader', { name: 'Responsable' })).toBeVisible()
  await expectNoHorizontalScroll(page)
  if (testInfo.project.name === 'mobile') {
    // Al empezar, una flecha avisa de que hay más pestañas de las que caben.
    await expect(breakdown.getByRole('button', { name: 'Siguiente' })).toBeVisible()
  }

  await hotel.click()
  await expect(hotel).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByRole('columnheader', { name: 'Hotel' })).toBeVisible()
  await expect(panel.locator('tbody tr').first().locator('td').first()).toContainText(/Hotel|Resort/)

  // La última pestaña también se alcanza en el móvil, donde no caben las cuatro.
  const priority = breakdown.getByRole('tab', { name: 'Prioridad' })
  await priority.click()
  await expect(priority).toHaveAttribute('aria-selected', 'true')
  // Entera dentro del bloque, no cortada por el borde.
  await expect
    .poll(async () => {
      const [tab, block] = await Promise.all([priority.boundingBox(), breakdown.boundingBox()])
      return tab.x + tab.width <= block.x + block.width
    })
    .toBe(true)
  await expect(panel.getByRole('columnheader', { name: 'Prioridad' })).toBeVisible()

  const barCell = panel.locator('tbody tr').first().locator('.breakdown__bar-cell')
  const onTime = panel.getByRole('columnheader', { name: 'En plazo' })
  if (testInfo.project.name === 'mobile') {
    await expect(barCell).toBeHidden()
    await expect(onTime).toBeHidden()
  } else {
    await expect(barCell).toBeVisible()
    await expect(onTime).toBeVisible()
  }
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
})

// Los pasos del apartado "Cuadro de mando" del README, con los controles y no con la URL hecha.
test('la pregunta de ejemplo del README', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile'
  await openDashboard(page)
  if (mobile) {
    const toggle = page.getByRole('button', { name: 'Filtros', exact: true })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByRole('combobox', { name: 'Prioridad' })).toBeHidden()
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  }

  // 1. Prioridad "Crítica": la aplica la API y lo recalcula todo.
  await page.getByRole('combobox', { name: 'Prioridad' }).click()
  await page.getByRole('option', { name: 'Crítica' }).click()
  await expect.poll(() => new URL(page.url()).searchParams.get('priority')).toBe('CRITICAL')
  const token = await page.evaluate(() => localStorage.getItem('ada_token'))
  const response = await page.request.get('/api/issues?priority=CRITICAL&size=500', {
    headers: { Authorization: `Bearer ${token}` }
  })
  const pending = (await response.json()).content.filter((issue) => issue.estado !== 'CLOSED')
  await expect(kpiCard(page, 'Pendientes').locator('.kpi__value')).toHaveText(String(pending.length))
  const rows = page.locator('.dashboard__attention tbody tr')
  await expect(rows.first()).toBeVisible()
  for (const priority of await rows.locator('.p-tag').allInnerTexts()) {
    expect(priority).toBe('Crítica')
  }

  // 2. El primer hotel de la pestaña "Hotel" es el que acumula más críticas vencidas.
  const breakdown = page.locator('.dashboard__breakdown')
  await breakdown.getByRole('tab', { name: 'Hotel' }).click()
  const topHotel = await breakdown
    .getByRole('tabpanel')
    .locator('tbody tr')
    .first()
    .locator('td')
    .first()
    .innerText()

  // 3. Con ese hotel en el filtro, "Requiere atención" lista sus críticas vencidas.
  await page.getByRole('combobox', { name: 'Hotel' }).click()
  await page.getByRole('option', { name: topHotel, exact: true }).click()
  await expect.poll(() => new URL(page.url()).searchParams.get('hotelId')).toMatch(/^\d+$/)
  await expect(rows.first()).toBeVisible()
  if (!mobile) {
    for (const hotel of await rows.locator('td:nth-child(4)').allInnerTexts()) {
      expect(hotel).toBe(topHotel)
    }
  }
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)

  // Los filtros viven en la URL: una recarga los conserva.
  await page.reload()
  await expect(kpiCard(page, 'Pendientes')).toBeVisible()
  if (mobile) {
    // Con el panel plegado, el botón dice cuántos filtros hay puestos.
    await page.getByRole('button', { name: 'Filtros (2)' }).click()
  }
  await expect(page.getByRole('combobox', { name: 'Prioridad' })).toHaveText('Crítica')
  await expect(page.getByRole('combobox', { name: 'Hotel' })).toHaveText(topHotel)
})
