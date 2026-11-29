import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import IssueAuditCard from './IssueAuditCard.vue'
import { fetchAudit } from '../api/audits'

vi.mock('../api/audits', () => ({ fetchAudit: vi.fn() }))

describe('IssueAuditCard', () => {
  beforeEach(() => {
    fetchAudit.mockReset()
  })

  it('si falla la carga, enseña la plantilla y el aviso', async () => {
    fetchAudit.mockRejectedValue({ code: 'ERR_NETWORK' })
    const wrapper = mount(IssueAuditCard, {
      props: { hotelId: 4, auditId: 18, plantilla: 'ADA Prevención de legionela' },
      global: { plugins: [[PrimeVue, { theme: 'none' }]] }
    })
    await flushPromises()

    const audit = wrapper.find('section[aria-labelledby="audit-title"]').text()
    expect(fetchAudit).toHaveBeenCalledWith(4, 18)
    expect(audit).toContain('ADA Prevención de legionela')
    expect(audit).toContain('No se pudieron cargar los datos de la auditoría')
  })
})
