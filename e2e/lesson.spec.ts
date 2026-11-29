import { expect, test } from '@playwright/test'
import { logIn, playToEnd } from './helpers.ts'

test('a Learner plays the sample Lesson to the end screen, with real audio, and after a reload Home shows it done', async ({ page }) => {
  await logIn(page)
  // The sample Lesson sits behind Units 0 and 1 on the path, so it is opened by its link.
  await page.goto('/lesson/food-drink-1')
  await expect(page.getByRole('heading', { name: 'Im Restaurant bestellen' })).toBeVisible()

  const clip = page.waitForResponse((r) => r.url().endsWith('.mp3') && r.ok())
  await page.getByRole('button', { name: /辣吗？/ }).click()
  await clip
  await expect(page.getByText('Scharf?')).toBeVisible()

  await page.getByRole('button', { name: 'Jetzt üben' }).click()
  await playToEnd(page, 'Lektion geschafft!')
  await expect(page.getByText(/^\+1[05] XP$/)).toBeVisible()
  await expect(page.getByRole('list', { name: 'Bewertung pro Wort' })).toContainText('不辣')
  await expect(page.getByRole('status')).toHaveText('Gespeichert ✓')

  await page.getByRole('link', { name: 'Fertig' }).click()
  await page.reload()
  const sample = page.getByRole('link', { name: /Im Restaurant bestellen/ })
  await expect(sample).toHaveAttribute('href', '/lesson/food-drink-1')
  await expect(sample.getByLabel('erledigt')).toBeVisible()
  await expect(page.getByRole('link', { name: /Die vier Töne/ })).toHaveAttribute('aria-current', 'step')
})
