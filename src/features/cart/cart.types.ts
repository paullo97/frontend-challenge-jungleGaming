export interface CartLine {
  nftId: string
  quantity: number
}

export interface QuoteItem {
  nftId: string
  name: string
  image: string
  quantity: number
  unitPrice: string
  subtotal: string
  available: number
  version: number
}

export interface CartQuote {
  id: string
  items: QuoteItem[]
  subtotal: string
  discount: string
  networkFee: string
  total: string
  couponCode?: string
  createdAt: string
}

export interface MockOrder {
  id: string
  transactionId?: string
  createdAt: string
  quoteId: string
  idempotencyKey?: string
  couponCode?: string
  items: QuoteItem[]
  subtotal: string
  discount: string
  networkFee: string
  total: string
  walletName: string
  network: string
  paymentMethod: string
  status: 'pending' | 'confirmed' | 'rejected'
  version: number
  userId?: string
}

export interface ApiErrorBody {
  error?: { code?: string; message?: string; field?: string }
  quote?: CartQuote
}

export interface FavoriteList {
  nftIds: string[]
}
