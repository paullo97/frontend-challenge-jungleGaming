import { test, expect } from '@playwright/test'
import { addNFTToCart, addPrimaryWallet, completeProfile, openClean, register } from './helpers'

test('recebe nft.updated pelo socket.io-client e ignora eventos duplicados ou antigos', async ({ page }) => {
  await openClean(page, '/', 'nft-update-duplicates')
  expect(await page.evaluate(() => sessionStorage.getItem('kurio.test-scenario'))).toBe('nft-update-duplicates')
  await register(page)
  await expect.poll(() => page.evaluate(() => {
    const overrides = JSON.parse(localStorage.getItem('kurio.nft-overrides.v1') ?? '{}')
    return overrides['kurio-001']?.version
  })).toBe(2)
  const update = await page.evaluate(() => JSON.parse(localStorage.getItem('kurio.nft-overrides.v1') ?? '{}')['kurio-001'])
  expect(update.price).toBe('1.39')
  expect(update.available).toBe(0)
})

test('restabelece a inscrição Socket.IO após atualizar a página autenticada', async ({ page }) => {
  await openClean(page, '/', 'nft-update')
  await register(page)
  await expect.poll(() => page.evaluate(() => {
    const overrides = JSON.parse(localStorage.getItem('kurio.nft-overrides.v1') ?? '{}')
    return overrides['kurio-001']?.price
  })).toBe('1.39')
  await page.reload()
  await expect(page).toHaveURL(/\/profile$/)
  await expect.poll(() => page.evaluate(() => {
    const overrides = JSON.parse(localStorage.getItem('kurio.nft-overrides.v1') ?? '{}')
    return overrides['kurio-001']?.version
  })).toBe(2)
})

test('reconcilia o pedido confirmado com evento order.updated', async ({ page }) => {
  await openClean(page, '/', 'order-confirmed')
  await register(page)
  await completeProfile(page)
  await addPrimaryWallet(page)
  await addNFTToCart(page)
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page).toHaveURL(/\/order-confirmation\?orderId=KUR-/)
  await expect.poll(() => page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('kurio.mock-auth.v1') ?? '{}')
    const orders = JSON.parse(localStorage.getItem(`kurio.orders.${store.session.user.id}`) ?? '[]')
    return orders[0]?.version
  })).toBe(2)
})
