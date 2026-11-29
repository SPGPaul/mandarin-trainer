import { expect, test } from '@playwright/test'
import { logIn } from './helpers.ts'

test('the Pinyin fading switch stays off after a reload', async ({ page }) => {
  await logIn(page)
  await page.getByRole('link', { name: /Profil/ }).click()
  const fading = page.getByRole('switch', { name: 'Pinyin automatisch ausblenden' })
  await expect(fading).toBeEnabled()
  await expect(fading).toBeChecked()

  await fading.click()
  await expect(fading).not.toBeChecked()

  await page.reload()
  await expect(fading).toBeEnabled()
  await expect(fading).not.toBeChecked()
})
