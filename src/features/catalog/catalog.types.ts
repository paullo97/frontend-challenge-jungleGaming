export interface NFTItem {
  id: string
  name: string
  collection: string
  artist: string
  artistHandle: string
  price: string
  previousPrice?: string
  image: string
  category: string
  edition: string
  supply: number
  available: number
  auction: boolean
  description: string
  blockchain: string
  contract: string
  tokenId: string
  attributes: { trait: string; value: string }[]
  reviews: number
}

export interface CatalogParams {
  q?: string
  category?: string
  sort?: 'recent' | 'price-asc' | 'price-desc'
  page?: number
  min?: string
  max?: string
  available?: boolean
  auction?: boolean
}

export interface CatalogResult {
  items: NFTItem[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}
