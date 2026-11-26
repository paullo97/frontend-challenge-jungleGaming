import { test, expect } from '@playwright/test'
import { addNFTToCart, addPrimaryWallet, completeProfile, openClean, register } from './helpers'

test('baseline visual da página inicial', async ({ page }) => {
  await openClean(page)
  await expect(page).toHaveScreenshot('home.png', { fullPage: true, animations: 'disabled', maxDiffPixels: 120 })
})

test('baseline visual do detalhe do NFT', async ({ page }) => {
  await openClean(page, '/nft/kurio-001')
  await expect(page).toHaveScreenshot('nft-detail.png', { fullPage: true, animations: 'disabled', maxDiffPixels: 120 })
})

test('baseline visual do carrinho', async ({ page }) => {
  await openClean(page)
  await register(page)
  await addNFTToCart(page)
  await page.goto('/cart')
  await expect(page).toHaveScreenshot('cart.png', { fullPage: true, animations: 'disabled', maxDiffPixels: 120 })
})

test('baseline visual da tela de pagamento', async ({ page }) => {
  await openClean(page)
  await register(page)
  await completeProfile(page)
  await addPrimaryWallet(page)
  await addNFTToCart(page)
  await page.goto('/checkout')
  await expect(page).toHaveScreenshot('checkout.png', { fullPage: true, animations: 'disabled', maxDiffPixels: 120 })
})
