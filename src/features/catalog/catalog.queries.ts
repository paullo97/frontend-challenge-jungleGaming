import { useQuery } from '@tanstack/react-query'
import { getCatalog, getNFT } from './catalog.api'
import type { CatalogParams } from './catalog.types'

export const catalogQueryKey = (params: CatalogParams) => ['nfts', params] as const
export const nftQueryKey = (id: string) => ['nft', id] as const

export function useCatalog(params: CatalogParams) {
  return useQuery({ queryKey: catalogQueryKey(params), queryFn: () => getCatalog(params), staleTime: 30_000 })
}

export function useNFT(id: string) {
  return useQuery({ queryKey: nftQueryKey(id), queryFn: () => getNFT(id), enabled: Boolean(id), staleTime: 60_000 })
}
