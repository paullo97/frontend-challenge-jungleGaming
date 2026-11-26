import { useQuery } from '@tanstack/react-query'
import { getQuote } from './cart.api'
import type { CartLine } from './cart.types'

export const cartQueryKey = (userId?: string) => ['cart', userId] as const
export const quoteQueryKey = (items: CartLine[], couponCode?: string) => ['quote', items, couponCode ?? null] as const

export function useCartQuote(items: CartLine[], couponCode?: string) {
  return useQuery({
    queryKey: quoteQueryKey(items, couponCode),
    queryFn: () => getQuote(items, couponCode),
    enabled: items.length > 0,
    staleTime: 0,
    retry: false,
  })
}
