import { api } from '../../lib/api'
import type { CatalogParams, CatalogResult, NFTItem } from './catalog.types'

export async function getCatalog(params: CatalogParams) {
  const response = await api.get<CatalogResult>('/nfts', { params })
  return response.data
}

export async function getNFT(id: string) {
  const response = await api.get<NFTItem>(`/nfts/${id}`)
  // O detalhe continua renderizável mesmo quando uma fonte de dados omite atributos.
  return {
    ...response.data,
    attributes: Array.isArray(response.data.attributes) ? response.data.attributes : [],
  }
}
