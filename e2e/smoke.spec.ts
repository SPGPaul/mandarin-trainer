import { expect, test } from '@playwright/test'

test('the installed app shell loads and navigates', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Lernen' })).toBeVisible()
  await page.getByRole('link', { name: /Rangliste/ }).click()
  await expect(page.getByRole('heading', { name: 'Rangliste' })).toBeVisible()
})

test('a deep link works (SPA fallback) and a web manifest is served', async ({ page, request }) => {
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible()
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBe(true)
  expect((await manifest.json()).display).toBe('standalone')
})
