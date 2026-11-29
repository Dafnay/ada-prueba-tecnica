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
  /\b(OPEN|IN_PROGRESS|CLOSED|LOW|MEDIUM|HIGH|CRITICAL|COCINA|HABITACIONES|PISCINA|SEGURIDAD|LEGIONELLA|ALMACEN|COMPLETED|IN_REVIEW)\b/

function kpiCard(page, label) {
  return page.locator('.kpi').filter({ has: page.getByText(label, { exact: true }) })
}

async function openDashboard(page) {
  await loginAs(page, 'eneko.irigoyen')
  await expect(page.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible()
  await expect(kpiCard(page, 'Pendientes')).toBeVisible()
}

test('el cuadro de mando muestra las cifras clave', async ({ page }) => {
  // Antes de entrar: la carga del cuadro de mando empieza con el login.
  const listRequests = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname === '/api/issues') {
      listRequests.push(url)
    }
  })
  const aggregatesResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/issues/aggregates'
  )
  await openDashboard(page)

  for (const label of KPI_LABELS) {
    await expect(kpiCard(page, label)).toBeVisible()
  }
  // Sin cifras fijas (el seed cambia con el día): las pendientes son las abiertas más las en curso.
  const pending = Number(await kpiCard(page, 'Pendientes').locator('.kpi__value').innerText())
  const detail = await kpiCard(page, 'Pendientes').locator('.kpi__detail').innerText()
  const [, open, inProgress] = detail.match(/^(\d+) abiertas? · (\d+) en curso$/)
  expect(pending).toBe(Number(open) + Number(inProgress))
  // Las cifras son las que calcula la API, y del listado solo se piden las vencidas.
  const { kpis } = await (await aggregatesResponse).json()
  expect(pending).toBe(kpis.pending)
  expect(listRequests.length).toBeGreaterThan(0)
  for (const url of listRequests) {
    expect(url.searchParams.get('overdue')).toBe('true')
  }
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

test('requiere atención enlaza al detalle', async ({ page }, testInfo) => {
  await openDashboard(page)

  const attention = page.locator('.dashboard__attention')
  const rows = attention.locator('tbody tr')
  await expect(rows.first()).toBeVisible()
  await expect(attention.getByRole('button', { name: 'Página siguiente' })).toBeVisible()

  // Con un filtro puesto, para comprobar que "Volver" lo conserva.
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Filtros', exact: true }).click()
  }
  await page.getByRole('combobox', { name: 'Prioridad' }).click()
  await page.getByRole('option', { name: 'Crítica' }).click()
  await expect.poll(() => new URL(page.url()).searchParams.get('priority')).toBe('CRITICAL')
  await expect(page.locator('section[aria-busy="true"]')).toHaveCount(0)

  const firstLink = rows.first().getByRole('link')
  const href = await firstLink.getAttribute('href')
  const title = await firstLink.innerText()
  await firstLink.click()

  await expect.poll(() => new URL(page.url()).pathname).toBe(href)
  expect(href).toMatch(/^\/issues\/\d+$/)
  const id = href.split('/').pop()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  const token = await page.evaluate(() => localStorage.getItem('ada_token'))
  const response = await page.request.get(`/api/issues/${id}`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  const issue = await response.json()
  await expect(page.locator('section[aria-labelledby="history-title"] li')).toHaveCount(
    issue.historial.length
  )
  const audits = await page.request.get(`/api/audits?hotelId=${issue.hotelId}&size=100`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  const audit = (await audits.json()).content.find((item) => item.id === issue.auditId)
  await expect(page.locator('.issue__score')).toHaveText(`${audit.puntuacion} / 100`)
  expect(await page.locator('main').innerText()).not.toMatch(RAW_ENUMS)
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)

  await page.getByRole('link', { name: 'Volver al cuadro de mando' }).click()
  await expect.poll(() => new URL(page.url()).pathname).toBe('/')
  expect(new URL(page.url()).searchParams.get('priority')).toBe('CRITICAL')
  await expect(kpiCard(page, 'Pendientes')).toBeVisible()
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

test('cambia el estado de una NC y la vuelve a abrir', async ({ page }, testInfo) => {
  await openDashboard(page)

  // Una NC abierta de prioridad baja, distinta en cada proyecto: los dos corren a la vez y los
  // demás e2e trabajan con las críticas. El ciclo completo la deja abierta otra vez.
  const token = await page.evaluate(() => localStorage.getItem('ada_token'))
  const response = await page.request.get('/api/issues?status=OPEN&priority=LOW&size=2', {
    headers: { Authorization: `Bearer ${token}` }
  })
  const candidates = (await response.json()).content
  const id = candidates[testInfo.project.name === 'mobile' ? 1 : 0].id
  await page.goto(`/issues/${id}`)

  const status = page.locator('.issue__tags > *').first()
  const events = page.locator('section[aria-labelledby="history-title"] li')
  const dialog = page.getByRole('dialog')
  await expect(status).toHaveText('Abierta')
  const before = await events.count()

  await page.getByRole('button', { name: 'Pasar a en curso' }).click()
  await expect(dialog).toBeVisible()
  await expectNoSeriousA11yViolations(page)
  await expectNoHorizontalScroll(page)
  await dialog.getByRole('button', { name: 'Pasar a en curso' }).click()
  await expect(dialog).toBeHidden()
  await expect(status).toHaveText('En curso')
  await expect(events).toHaveCount(before + 1)

  await page.getByRole('button', { name: 'Cerrar la NC' }).click()
  await dialog.getByRole('button', { name: 'Cerrar la NC' }).click()
  await expect(dialog).toBeHidden()
  await expect(status).toHaveText('Cerrada')

  await page.getByRole('button', { name: 'Reabrir la NC' }).click()
  await dialog.getByRole('button', { name: 'Reabrir la NC' }).click()
  await expect(dialog.getByText('Para reabrir hace falta un comentario')).toBeVisible()
  await dialog.getByLabel('Comentario').fill('Reaparece en la revisión')
  await dialog.getByRole('button', { name: 'Reabrir la NC' }).click()
  await expect(dialog).toBeHidden()
  await expect(status).toHaveText('Abierta')
  await expect(events).toHaveCount(before + 3)
  await expect(events.last()).toContainText('eneko.irigoyen')
  await expect(events.last()).toContainText('Reaparece en la revisión')
})
