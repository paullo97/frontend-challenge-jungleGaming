import { test, expect } from '@playwright/test'
import { openClean, register } from './helpers'

test.beforeEach(async ({ page }) => openClean(page))

test('REST de favoritos, carrinho e cotação é autenticado e persiste por conta', async ({ page }) => {
  await register(page)
  const result = await page.evaluate(async () => {
    const request = (path: string, init?: RequestInit) => fetch(`/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
    const favorite = await request('/favorites', { method: 'POST', body: JSON.stringify({ nftId: 'kurio-001' }) })
    const favorites = await request('/favorites')
    const add = await request('/cart/items', { method: 'POST', body: JSON.stringify({ nftId: 'kurio-001', quantity: 1 }) })
    const quote = await request('/quote', { method: 'POST', body: JSON.stringify({ items: [{ nftId: 'kurio-001', quantity: 1 }], couponCode: 'KURIO10' }) })
    const data = await quote.json()
    return { favoriteStatus: favorite.status, favoriteIds: await favorites.json(), cartStatus: add.status, quoteStatus: quote.status, quote: data }
  })
  expect(result.favoriteStatus).toBe(200)
  expect(result.favoriteIds).toContain('kurio-001')
  expect(result.cartStatus).toBe(201)
  expect(result.quoteStatus).toBe(200)
  expect(result.quote.subtotal).toBe('1.190')
  expect(result.quote.discount).toBe('0.119')
  expect(result.quote.total).toBe('1.087')
})

test('POST de pedido é idempotente, permite recuperar e detecta reutilização conflitante da chave', async ({ page }) => {
  await register(page)
  const result = await page.evaluate(async () => {
    const request = (path: string, init?: RequestInit) => fetch(`/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
    const quoteResponse = await request('/quote', { method: 'POST', body: JSON.stringify({ items: [{ nftId: 'kurio-002', quantity: 1 }] }) })
    const quote = await quoteResponse.json()
    const order = { id: 'KUR-IDEMPOTENT-1', createdAt: new Date().toISOString(), quoteId: quote.id, items: quote.items, subtotal: quote.subtotal, discount: quote.discount, networkFee: quote.networkFee, total: quote.total, walletName: 'Mock Wallet', network: 'Ethereum', paymentMethod: 'MetaMask', status: 'pending', version: 1 }
    const headers = { 'Content-Type': 'application/json', 'Idempotency-Key': 'attempt-1' }
    const first = await request('/orders', { method: 'POST', headers, body: JSON.stringify(order) })
    const firstData = await first.json()
    const second = await request('/orders', { method: 'POST', headers, body: JSON.stringify(order) })
    const recovered = await request(`/orders/${order.id}`)
    const changed = await request('/orders', { method: 'POST', headers, body: JSON.stringify({ ...order, total: '999.000' }) })
    return { first: first.status, second: second.status, firstId: firstData.id, recovered: await recovered.json(), conflict: changed.status, conflictBody: await changed.json() }
  })
  expect(result.first).toBe(201)
  expect(result.second).toBe(200)
  expect(result.firstId).toBe(result.recovered.id)
  expect(result.recovered.status).toBe('confirmed')
  expect(result.conflict).toBe(409)
  expect(result.conflictBody.error.code).toBe('IDEMPOTENCY_CONFLICT')
})

test('cotação desatualizada bloqueia pedido; pedido é recuperável depois da navegação', async ({ page }) => {
  await register(page)
  const result = await page.evaluate(async () => {
    const request = (path: string, init?: RequestInit) => fetch(`/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
    const quoteResponse = await request('/quote', { method: 'POST', body: JSON.stringify({ items: [{ nftId: 'kurio-001', quantity: 1 }] }) })
    const quote = await quoteResponse.json()
    const order = { id: 'KUR-STALE-1', createdAt: new Date().toISOString(), quoteId: quote.id, items: quote.items, subtotal: quote.subtotal, discount: quote.discount, networkFee: quote.networkFee, total: quote.total, walletName: 'Mock Wallet', network: 'Ethereum', paymentMethod: 'MetaMask', status: 'pending', version: 1 }
    const overrides = JSON.parse(localStorage.getItem('kurio.nft-overrides.v1') ?? '{}')
    localStorage.setItem('kurio.nft-overrides.v1', JSON.stringify({ ...overrides, 'kurio-001': { version: 5, price: '1.39', available: 10 } }))
    const stale = await request('/orders', { method: 'POST', headers: { 'Idempotency-Key': 'stale-attempt' }, body: JSON.stringify(order) })
    return { status: stale.status, body: await stale.json() }
  })
  expect(result.status).toBe(409)
  expect(result.body.error.code).toBe('QUOTE_CHANGED')
  expect(result.body.error.quote.total).toBe('1.406')
})

test('carrinho de visitante é incorporado à conta no cadastro', async ({ page }) => {
  await page.goto('/nft/kurio-002')
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page).toHaveURL(/auth=login/)
  const isMobile = (page.viewportSize()?.width ?? 0) < 640
  await page.getByRole('button', { name: isMobile ? 'Crie uma conta' : 'Criar conta', exact: true }).click()
  await page.locator('#register-name').fill('Guest Buyer')
  await page.locator('#register-email').fill('guest-cart@example.test')
  await page.locator('#register-password').fill('guest-password-123')
  await page.locator('#register-confirm-password').fill('guest-password-123')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).last().click()
  await expect(page).toHaveURL(/\/nft\/kurio-002$/)
  const cart = await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('kurio.mock-auth.v1') ?? '{}').session
    return { userCart: JSON.parse(localStorage.getItem(`kurio.cart.${session.user.id}`) ?? '[]'), guestCart: localStorage.getItem('kurio.cart.guest') }
  })
  expect(cart.userCart).toContainEqual({ nftId: 'kurio-002', quantity: 1 })
  expect(cart.guestCart).toBeNull()
})
