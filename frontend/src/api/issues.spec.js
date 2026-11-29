import { beforeEach, describe, expect, it, vi } from 'vitest'
import http from './http'
import { fetchAllIssues } from './issues'

vi.mock('./http', () => ({ default: { get: vi.fn() } }))

function page(content, pageNumber, totalPages) {
  return { data: { content, page: pageNumber, size: 500, totalElements: 0, totalPages } }
}

describe('fetchAllIssues', () => {
  beforeEach(() => {
    http.get.mockReset()
  })

  it('con una página hace una sola petición de 500 con los filtros', async () => {
    http.get.mockResolvedValueOnce(page([{ id: 1 }, { id: 2 }, { id: 3 }], 0, 1))

    const issues = await fetchAllIssues({ section: 'COCINA', hotelId: 3 })

    expect(issues.map((issue) => issue.id)).toEqual([1, 2, 3])
    expect(http.get).toHaveBeenCalledTimes(1)
    // indexes: null hace que un array viaje como parámetro repetido (sort=a&sort=b), que es lo
    // que entiende Spring; sin él, axios lo envía como sort[]=a y Spring lo ignora.
    expect(http.get).toHaveBeenCalledWith('/api/issues', {
      params: { section: 'COCINA', hotelId: 3, size: 500, page: 0 },
      paramsSerializer: { indexes: null }
    })
  })

  it('pide el resto de páginas que dice la API y las junta en orden', async () => {
    http.get
      .mockResolvedValueOnce(page([{ id: 1 }], 0, 3))
      .mockResolvedValueOnce(page([{ id: 2 }], 1, 3))
      .mockResolvedValueOnce(page([{ id: 3 }], 2, 3))

    const issues = await fetchAllIssues({ priority: 'HIGH' })

    expect(issues.map((issue) => issue.id)).toEqual([1, 2, 3])
    expect(http.get.mock.calls.map(([, config]) => config.params)).toEqual([
      { priority: 'HIGH', size: 500, page: 0 },
      { priority: 'HIGH', size: 500, page: 1 },
      { priority: 'HIGH', size: 500, page: 2 }
    ])
  })

  it('si falla una página posterior, rechaza con ese error', async () => {
    const error = new Error('caída')
    http.get.mockResolvedValueOnce(page([{ id: 1 }], 0, 2)).mockRejectedValueOnce(error)

    await expect(fetchAllIssues()).rejects.toBe(error)
  })
})
