import { api } from '../../lib/api'
import type { CartLine, CartQuote, MockOrder } from './cart.types'

export async function getCart() {
  const { data } = await api.get<CartLine[]>('/cart')
  return data
}

export async function addCartItem(line: CartLine) {
  const { data } = await api.post<CartLine[]>('/cart/items', line)
  return data
}

export async function updateCartItem(nftId: string, quantity: number) {
  const { data } = await api.patch<CartLine[]>(`/cart/items/${nftId}`, { quantity })
  return data
}

export async function removeCartItem(nftId: string) {
  const { data } = await api.delete<CartLine[]>(`/cart/items/${nftId}`)
  return data
}

export async function getQuote(items: CartLine[], couponCode?: string) {
  const { data } = await api.post<CartQuote>('/quote', { items, couponCode })
  return data
}

export async function createOrder(order: MockOrder, idempotencyKey: string) {
  const { data } = await api.post<MockOrder>('/orders', order, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })
  return data
}

export async function getOrder(orderId: string) {
  const { data } = await api.get<MockOrder>(`/orders/${encodeURIComponent(orderId)}`)
  return data
}
