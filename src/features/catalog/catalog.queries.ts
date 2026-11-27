import { useQuery } from '@tanstack/react-query'
import { nfts } from './catalog.data'
import { getCatalog, getNFT } from './catalog.api'
import type { CatalogParams } from './catalog.types'

export const catalogQueryKey = (params: CatalogParams) => ['nfts', params] as const
export const nftQueryKey = (id: string) => ['nft', id] as const

export function useCatalog(params: CatalogParams) {
  const isDefaultCatalog = Object.values(params).every((value) => value === undefined)
  const scenario = import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS === 'true'
    ? sessionStorage.getItem('kurio.test-scenario')
    : null
  const hasInitialData = isDefaultCatalog && scenario !== 'catalog-slow' && scenario !== 'catalog-http-error'

  return useQuery({
    queryKey: catalogQueryKey(params),
    queryFn: () => getCatalog(params),
    staleTime: 30_000,
    initialData: hasInitialData ? {
      items: nfts.slice(0, 9),
      page: 1,
      pageSize: 9,
      total: nfts.length,
      totalPages: Math.ceil(nfts.length / 9),
    } : undefined,
    initialDataUpdatedAt: hasInitialData ? 0 : undefined,
  })
}

export function useNFT(id: string) {
  const initialData = nfts.find((item) => item.id === id)
  return useQuery({
    queryKey: nftQueryKey(id),
    queryFn: () => getNFT(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    initialData,
    initialDataUpdatedAt: initialData ? 0 : undefined,
  })
}
