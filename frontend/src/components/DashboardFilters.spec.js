import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import DashboardFilters from './DashboardFilters.vue'
import { fetchHotels } from '../api/hotels'

vi.mock('../api/hotels', () => ({ fetchHotels: vi.fn() }))

describe('DashboardFilters', () => {
  it('si fallan los hoteles, el campo lo dice', async () => {
    fetchHotels.mockRejectedValue({ code: 'ERR_NETWORK' })
    const wrapper = mount(DashboardFilters, {
      props: { filters: {} },
      global: { plugins: [[PrimeVue, { theme: 'none' }]] }
    })
    await flushPromises()

    const hotel = wrapper.find('#filter-hotel')
    expect(hotel.attributes('aria-disabled')).toBe('true')
    expect(hotel.text()).toBe('No se pudieron cargar los hoteles')
  })
})
