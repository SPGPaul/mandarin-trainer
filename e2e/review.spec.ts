import { expect, test } from '@playwright/test'
import { logIn, playToEnd } from './helpers.ts'

test('the Items of a finished Lesson come due, Home counts them, and a review session earns 1 XP per Item', async ({ page }) => {
  // A fake clock, so the Lesson's Items come due without waiting.
  await page.clock.install()
  await logIn(page)
  await expect(page.getByText('Keine Items fällig')).toBeVisible()

  await page.goto('/lesson/food-drink-1')
  await page.getByRole('button', { name: 'Jetzt üben' }).click()
  await playToEnd(page, 'Lektion geschafft!')
  await expect(page.getByRole('status')).toHaveText('Gespeichert ✓')
  await page.getByRole('link', { name: 'Fertig' }).click()
  // Just learnt: due again in 1 to 10 minutes.
  await expect(page.getByText('Keine Items fällig')).toBeVisible()

  await page.clock.fastForward('15:00')
  await page.reload()
  const dueLink = page.getByRole('link', { name: /\d+ Items fällig/ })
  await expect(dueLink).toBeVisible()
  const due = Number((await dueLink.textContent())!.match(/(\d+) Items fällig/)![1])
  expect(due).toBe(7) // 水 茶 我要 这个 不辣 买单 谢谢

  await dueLink.click()
  await expect(page.getByText(`${due} Items fällig.`)).toBeVisible()
  await page.getByRole('button', { name: 'Los geht’s' }).click()
  await playToEnd(page, 'Wiederholung geschafft!')
  await expect(page.getByText(`+${due} XP`)).toBeVisible()
  await expect(page.getByRole('list', { name: 'Bewertung pro Wort' })).toContainText('不辣')
  await expect(page.getByRole('status')).toHaveText('Gespeichert ✓')

  await page.getByRole('link', { name: 'Fertig' }).click()
  await page.reload()
  await expect(page.getByText('Keine Items fällig')).toBeVisible()
})
