import type { CartLine, MockOrder } from './cart.types'

export type { CartLine, MockOrder } from './cart.types'

export const cartStorageKey = (userId: string) => `kurio.cart.${userId}`
export const guestCartStorageKey = 'kurio.cart.guest'
export const couponStorageKey = (userId: string) => `kurio.cart-coupon.${userId}`
export const ordersStorageKey = (userId: string) => `kurio.orders.${userId}`
export const pendingOrderStorageKey = (userId: string) => `kurio.pending-order.${userId}`
export const orderIdempotencyKey = (userId: string) => `kurio.order-idempotency.${userId}`

export function readCart(userId: string): CartLine[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(cartStorageKey(userId)) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored.filter((line): line is CartLine => Boolean(line && typeof line.nftId === 'string' && Number.isInteger(line.quantity) && line.quantity > 0))
  } catch {
    return []
  }
}

export function writeCart(userId: string, cart: CartLine[]) {
  localStorage.setItem(cartStorageKey(userId), JSON.stringify(cart))
  window.dispatchEvent(new Event('kurio:cart-updated'))
}

export function readOrders(userId: string): MockOrder[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(ordersStorageKey(userId)) ?? '[]')
    return Array.isArray(stored) ? stored as MockOrder[] : []
  } catch {
    return []
  }
}
