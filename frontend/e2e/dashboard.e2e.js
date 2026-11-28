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

  const text = await page.locator('main').textContent()
  expect(text).not.toMatch(RAW_ENUMS)
})
