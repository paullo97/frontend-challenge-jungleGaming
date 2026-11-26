import { test, expect } from '@playwright/test'
import { openClean } from './helpers'

test('exibe skeleton durante catálogo lento e depois mostra os cards', async ({ page }) => {
  await openClean(page, '/', 'catalog-slow')
  await expect(page.getByLabel('Carregando obras')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Emerald Ape #042', exact: true })).toBeVisible({ timeout: 10_000 })
})

test('informa falha de catálogo e recupera após nova tentativa', async ({ page }) => {
  await openClean(page, '/', 'catalog-http-error')
  await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível carregar as obras' })).toBeVisible()
  await page.evaluate(() => sessionStorage.removeItem('kurio.test-scenario'))
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByRole('link', { name: 'Emerald Ape #042', exact: true })).toBeVisible()
})
