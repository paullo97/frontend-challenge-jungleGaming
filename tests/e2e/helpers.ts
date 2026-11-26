import { expect, type Page } from '@playwright/test'

export async function openClean(page: Page, path = '/', scenario?: string) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__playwright_cleaned')) {
      localStorage.clear()
      sessionStorage.clear()
      sessionStorage.setItem('__playwright_cleaned', 'yes')
    }
  })
  if (scenario) await page.addInitScript((value) => sessionStorage.setItem('kurio.test-scenario', value), scenario)
  await page.goto(path)
  await page.waitForFunction(() => document.documentElement.dataset.apiReady === 'true')
}

export async function register(page: Page, email = 'colecionador@example.test', name = 'Colecionador Teste', password = 'KurioTeste123!') {
  await page.goto('/?auth=register')
  await page.locator('#register-name').fill(name)
  await page.locator('#register-email').fill(email)
  await page.locator('#register-password').fill(password)
  await page.locator('#register-confirm-password').fill(password)
  await page.getByRole('button', { name: 'Criar conta', exact: true }).last().click()
  await expect(page).toHaveURL(/\/profile$/)
}

export async function logout(page: Page) {
  const sidebarLogout = page.getByRole('button', { name: /^Sair$/ })
  if (await sidebarLogout.isVisible().catch(() => false)) {
    await sidebarLogout.click()
  } else {
    await page.getByRole('button', { name: /Colecionador|Meu perfil|Conta/ }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).click()
  }
  await expect(page).toHaveURL((url) => url.pathname === '/')
}

export async function completeProfile(page: Page, name = 'Colecionador Atualizado', email = 'colecionador@example.test') {
  await page.goto('/profile')
  await page.locator('input[name="displayName"]').fill(name)
  await page.locator('input[name="username"]').fill('colecionador-teste')
  await page.locator('input[name="email"]').fill(email)
  await page.locator('input[name="ensName"]').fill('colecionador.eth')
  await page.locator('input[name="walletAlias"]').fill('Minha Ledger')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Dados do perfil salvos.')).toBeVisible()
}

export async function addPrimaryWallet(page: Page) {
  await page.goto('/profile/wallets')
  await page.locator('input[name="name"]').fill('Carteira principal')
  await page.locator('input[name="walletAlias"]').fill('Minha Ledger')
  await page.getByLabel('Rede *').selectOption('Ethereum')
  await page.locator('input[name="ensName"]').fill('colecionador.eth')
  await page.locator('input[name="address"]').fill('0x1234567890abcdef1234567890abcdef12345678')
  await page.locator('input[name="referralCode"]').fill('KURIO10')
  await page.locator('input[name="email"]').fill('colecionador@example.test')
  await page.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(page.getByText('Carteira salva.')).toBeVisible()
}

export async function addNFTToCart(page: Page, nftId = 'kurio-001') {
  await page.goto(`/nft/${nftId}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'adicionado ao carrinho' })).toBeVisible()
}
