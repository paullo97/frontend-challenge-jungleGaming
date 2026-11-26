import { test, expect } from '@playwright/test'
import { addNFTToCart, addPrimaryWallet, completeProfile, openClean, register } from './helpers'

test.beforeEach(async ({ page }) => openClean(page))

async function setupReadyBuyer(page: Parameters<typeof register>[0]) {
  await register(page)
  await completeProfile(page)
  await addPrimaryWallet(page)
}

test('carrinho edita quantidades, remove itens, aplica cupom e persiste após refresh', async ({ page }) => {
  await setupReadyBuyer(page)
  await page.goto('/nft/kurio-002')
  await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'adicionado ao carrinho' })).toBeVisible()
  await page.getByRole('banner').getByRole('button', { name: /^Carrinho/ }).click()
  await page.getByRole('link', { name: 'Ver carrinho completo' }).click()

  const row = page.getByRole('listitem').filter({ hasText: 'Sage Hood #043' })
  await expect(row).toBeVisible()
  await expect(row.getByText('2', { exact: true })).toBeVisible()
  await page.getByRole('textbox', { name: 'Código promocional' }).fill('KURIO10')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: '10% de desconto' })).toBeVisible()
  await expect(page.getByText('− 0,17 ETH')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: 'Sage Hood #043' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Código promocional' })).toHaveValue('KURIO10')
  await page.getByRole('button', { name: 'Remover Sage Hood #043' }).click()
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
})

test('checkout exige perfil completo e uma carteira salva antes de liberar a compra', async ({ page }) => {
  await register(page)
  await addNFTToCart(page)
  await page.goto('/checkout')
  await expect(page.getByText('Complete seu perfil antes de pagar')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeDisabled()

  await completeProfile(page)
  await page.goto('/checkout')
  await expect(page.getByText('Cadastre uma carteira para continuar')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeDisabled()
})

test('conclui a compra e mostra o recibo sem TopBar ou rodapé', async ({ page }) => {
  await setupReadyBuyer(page)
  await addNFTToCart(page, 'kurio-002')
  await page.goto('/cart')
  await page.getByRole('button', { name: 'Conectar e finalizar' }).click()
  await expect(page).toHaveURL(/\/checkout$/)
  await expect(page.getByRole('radio', { name: /Carteira principal/ })).toBeChecked()
  await page.getByRole('button', { name: 'Confirmar compra' }).click()

  await expect(page).toHaveURL(/\/order-confirmation\?orderId=KUR-/)
  await expect(page.getByRole('dialog', { name: 'Sua NFT agora está na sua carteira' })).toBeVisible()
  await expect(page.getByText('Nenhum ativo ou valor foi transferido na blockchain.')).toBeVisible()
  await expect(page.getByRole('banner')).toHaveCount(0)
  await expect(page.locator('footer')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('dialog')).toBeVisible()
  const orderCount = await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('kurio.mock-auth.v1') ?? '{}')
    const userId = store.session.user.id
    return JSON.parse(localStorage.getItem(`kurio.orders.${userId}`) ?? '[]').length
  })
  expect(orderCount).toBe(1)
})

test('recupera uma compra recusada sem limpar carrinho e finaliza ao tentar de novo', async ({ page }) => {
  await openClean(page, '/', 'payment-error')
  await register(page)
  await completeProfile(page)
  await addPrimaryWallet(page)
  await addNFTToCart(page)
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Pagamento recusado pela carteira simulada' })).toBeVisible()
  await expect(page.getByText('Emerald Ape #042')).toBeVisible()
  await page.evaluate(() => sessionStorage.removeItem('kurio.test-scenario'))
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page).toHaveURL(/\/order-confirmation\?orderId=KUR-/)
})

test('recupera timeout sem duplicar o mesmo pedido', async ({ page }) => {
  await openClean(page, '/', 'payment-timeout')
  await register(page)
  await completeProfile(page)
  await addPrimaryWallet(page)
  await addNFTToCart(page)
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'A confirmação demorou' })).toBeVisible()
  const pendingOrderId = await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('kurio.mock-auth.v1') ?? '{}')
    const orders = JSON.parse(localStorage.getItem(`kurio.orders.${store.session.user.id}`) ?? '[]')
    return orders[0]?.id
  })
  expect(pendingOrderId).toMatch(/^KUR-/)
  await page.evaluate(() => sessionStorage.removeItem('kurio.test-scenario'))
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?orderId=${pendingOrderId}$`))
  const orderCount = await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('kurio.mock-auth.v1') ?? '{}')
    return JSON.parse(localStorage.getItem(`kurio.orders.${store.session.user.id}`) ?? '[]').length
  })
  expect(orderCount).toBe(1)
})

test('link completo do carrinho aparece no resumo do TopBar', async ({ page }) => {
  await register(page)
  await addNFTToCart(page)
  await page.getByRole('banner').getByRole('button', { name: /^Carrinho/ }).click()
  await expect(page.getByRole('link', { name: 'Ver carrinho completo' })).toBeVisible()
  await page.getByRole('link', { name: 'Ver carrinho completo' }).click()
  await expect(page).toHaveURL(/\/cart$/)
})
