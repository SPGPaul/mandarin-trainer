import { expect, test, type Page } from '@playwright/test'

// The e2e build uses the in-memory fake backend with the user paul / geheim-123.
async function logIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Benutzername').fill('paul')
  await page.getByLabel('Passwort').fill('geheim-123')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByRole('heading', { name: 'Lernen' })).toBeVisible()
}

test('a Learner logs in, navigates, stays logged in after a reload, and logs out', async ({ page }) => {
  await logIn(page)
  await page.getByRole('link', { name: /Rangliste/ }).click()
  await expect(page.getByRole('heading', { name: 'Rangliste' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Rangliste' })).toBeVisible()

  await page.getByRole('link', { name: /Profil/ }).click()
  await page.getByRole('button', { name: 'Abmelden' }).click()
  await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
})

test('a wrong password shows an error', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Benutzername').fill('paul')
  await page.getByLabel('Passwort').fill('falsch')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByRole('alert')).toContainText('stimmt nicht')
})

test('a deep link works (SPA fallback) and a web manifest is served', async ({ page, request }) => {
  await logIn(page)
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible()
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBe(true)
  expect((await manifest.json()).display).toBe('standalone')
})
