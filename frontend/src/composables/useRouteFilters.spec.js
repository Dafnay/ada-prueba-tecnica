import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useRouteFilters } from './useRouteFilters'
import { filtersFromQuery, queryFromFilters } from '../dashboard/filters'

describe('useRouteFilters', () => {
  it('limpia una URL con filtros no válidos y avisa una sola vez', async () => {
    const onChange = vi.fn()
    let routeFilters
    const Page = {
      setup() {
        routeFilters = useRouteFilters({ parse: filtersFromQuery, serialize: queryFromFilters, onChange })
        return () => null
      }
    }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', name: 'home', component: Page }]
    })
    await router.push('/?section=FOO')
    await router.isReady()
    mount(Page, { global: { plugins: [router] } })
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
    expect(onChange.mock.calls).toEqual([[{}]])

    routeFilters.setFilter('priority', 'CRITICAL')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ priority: 'CRITICAL' })
  })
})
