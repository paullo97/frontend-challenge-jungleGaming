import { test, expect } from '@playwright/test'
import { addPrimaryWallet, completeProfile, logout, openClean, register } from './helpers'

test.beforeEach(async ({ page }) => openClean(page))

test('cadastro, login inválido, logout e sessão expirada', async ({ page }) => {
  await register(page)
  await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()
  await logout(page)

  await page.goto('/?auth=login')
  await page.locator('#login-email').fill('colecionador@example.test')
  await page.locator('#login-password').fill('senha-incorreta')
  await page.getByRole('button', { name: 'Entrar', exact: true }).last().click()
  await expect(page.getByRole('status').filter({ hasText: 'E-mail ou senha inválidos' })).toBeVisible()

  await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('kurio.mock-auth.v1') ?? '{}')
    if (store.session) store.session.expiresAt = new Date(0).toISOString()
    localStorage.setItem('kurio.mock-auth.v1', JSON.stringify(store))
  })
  await page.goto('/profile/wallets')
  await expect(page).toHaveURL(/auth=login/)
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('rejeita cadastro duplicado e mantém dados isolados ao trocar de conta', async ({ page }) => {
  await register(page, 'um@example.test', 'Conta Um')
  await completeProfile(page, 'Conta Alpha', 'um@example.test')
  await logout(page)

  await page.goto('/?auth=register')
  await page.locator('#register-name').fill('Conta Duplicada')
  await page.locator('#register-email').fill('um@example.test')
  await page.locator('#register-password').fill('KurioTeste123!')
  await page.locator('#register-confirm-password').fill('KurioTeste123!')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).last().click()
  await expect(page.getByRole('alert').filter({ hasText: 'Já existe uma conta' })).toBeVisible()

  await page.goto('/?auth=register')
  await page.locator('#register-name').fill('Conta Dois')
  await page.locator('#register-email').fill('dois@example.test')
  await page.locator('#register-password').fill('KurioTeste123!')
  await page.locator('#register-confirm-password').fill('KurioTeste123!')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).last().click()
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.locator('input[name="displayName"]')).toHaveValue('Conta Dois')
  await expect(page.locator('input[name="email"]')).toHaveValue('dois@example.test')
})

test('salva perfil e avatar, altera senha e carteira e recupera tudo após refresh/login', async ({ page }) => {
  await register(page)
  await completeProfile(page)
  await page.getByLabel('Escolher imagem de avatar').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/H0cAAAAASUVORK5CYII=', 'base64'),
  })
  await expect(page.getByAltText('Prévia do avatar')).toBeVisible()
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Dados do perfil salvos.')).toBeVisible()

  await page.locator('input[name="currentPassword"]').fill('KurioTeste123!')
  await page.locator('input[name="newPassword"]').fill('KurioNova123!')
  await page.locator('input[name="confirmPassword"]').fill('KurioNova123!')
  await page.getByRole('button', { name: 'Salvar senha' }).click()
  await expect(page.getByText('Senha alterada.')).toBeVisible()

  await addPrimaryWallet(page)
  await page.reload()
  await expect(page.locator('input[name="address"]')).toHaveValue('0x1234567890abcdef1234567890abcdef12345678')
  await logout(page)
  await page.goto('/?auth=login')
  await page.locator('#login-email').fill('colecionador@example.test')
  await page.locator('#login-password').fill('KurioNova123!')
  await page.getByRole('button', { name: 'Entrar', exact: true }).last().click()
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.locator('input[name="displayName"]')).toHaveValue('Colecionador Atualizado')
  await expect(page.getByAltText('Prévia do avatar')).toBeVisible()
})

test('diálogo de autenticação mantém foco e valida os campos obrigatórios', async ({ page }) => {
  await page.goto('/?auth=login')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const focusedInsideDialog = await page.evaluate(() => {
    const dialogElement = document.querySelector('[role="dialog"]')
    return Boolean(dialogElement?.contains(document.activeElement))
  })
  expect(focusedInsideDialog).toBe(true)
  const email = page.locator('#login-email')
  await expect(email).toHaveAttribute('required', '')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})
