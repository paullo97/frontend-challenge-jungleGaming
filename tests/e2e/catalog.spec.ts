import { test, expect } from '@playwright/test'
import { openClean } from './helpers'

test.beforeEach(async ({ page }) => openClean(page))

test('combina busca, categoria, faixa de preço e ordenação na URL', async ({ page }) => {
  const search = page.getByRole('textbox', { name: 'Buscar obras' })
  await search.fill('Ape')
  await search.press('Enter')
  await expect(page).toHaveURL(/q=Ape/)

  await page.getByRole('button', { name: 'Arte digital', exact: true }).first().click()
  await expect.poll(() => new URL(page.url()).searchParams.get('category')).toBe('Arte digital')

  await page.getByRole('spinbutton', { name: 'Preço mínimo' }).fill('1')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect.poll(() => JSON.parse(new URL(page.url()).searchParams.get('min') ?? 'null')).toBe('1')

  await page.getByLabel('Ordenar obras').selectOption('price-desc')
  await expect(page).toHaveURL(/sort=price-desc/)
  await expect(search).toHaveValue('Ape')
  await page.reload()
  await expect(page.getByLabel('Ordenar obras')).toHaveValue('price-desc')
  await expect(search).toHaveValue('Ape')
})

test('paginação é combinada com histórico e restaura a página ao voltar', async ({ page }) => {
  const pagination = page.getByRole('navigation', { name: 'Paginação do catálogo' })
  await pagination.getByRole('button', { name: 'Página 2', exact: true }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(pagination.getByRole('button', { name: 'Página 2', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.goBack()
  await expect(page).not.toHaveURL(/page=2/)
})

test('mostra estado vazio quando a busca não encontra obras', async ({ page }) => {
  const search = page.getByRole('textbox', { name: 'Buscar obras' })
  await search.fill('obra-que-nao-existe-xyz')
  await search.press('Enter')
  await expect(page.getByText('Nenhuma obra encontrada')).toBeVisible()
})

test('abre um detalhe por URL direta e trata um identificador inexistente', async ({ page }) => {
  await page.goto('/nft/kurio-001')
  await expect(page.getByRole('heading', { name: 'Emerald Ape #042' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Detalhes do NFT' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Aumentar quantidade' })).toBeVisible()

  await page.goto('/nft/nft-inexistente')
  await expect(page.getByText('NFT não encontrado')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Voltar ao mercado' })).toBeVisible()
})

test('favorito é salvo por conta e continua selecionado após atualizar o detalhe', async ({ page }) => {
  await page.goto('/?auth=register')
  await page.locator('#register-name').fill('Favoritos')
  await page.locator('#register-email').fill('favoritos@example.test')
  await page.locator('#register-password').fill('KurioTeste123!')
  await page.locator('#register-confirm-password').fill('KurioTeste123!')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).last().click()
  await expect(page).toHaveURL(/\/profile$/)
  await page.goto('/nft/kurio-001')
  await page.getByRole('button', { name: 'Favoritar' }).click()
  await expect(page.getByRole('button', { name: 'Favoritado' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Favoritado' })).toBeVisible()
})
