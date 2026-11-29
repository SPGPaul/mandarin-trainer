import { expect, test, type Page } from '@playwright/test'

// The e2e build uses the in-memory fake backend with the user paul / geheim-123.
async function logIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Benutzername').fill('paul')
  await page.getByLabel('Passwort').fill('geheim-123')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByRole('heading', { name: 'Lernen' })).toBeVisible()
}

/** Gives some answer (not necessarily the right one), so Check can be pressed. */
async function answerSomehow(page: Page, heading: string) {
  if (heading === 'Finde die Paare') {
    const left = page.getByRole('group', { name: 'Zeichen' }).getByRole('button')
    const right = page.getByRole('group', { name: 'Deutsch' }).getByRole('button')
    for (let i = 0; i < (await left.count()); i++) {
      if (await left.nth(i).isDisabled()) continue
      await left.nth(i).click()
      for (let j = 0; j < (await right.count()) && !(await left.nth(i).isDisabled()); j++) {
        if (!(await right.nth(j).isDisabled())) await right.nth(j).click()
      }
    }
    return
  }
  const options = page.locator('button[aria-pressed]:enabled')
  if ((await options.count()) > 0) return options.first().click()
  await page.getByRole('group', { name: 'Bausteine' }).getByRole('button').first().click()
}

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
  const done = page.getByRole('heading', { name: 'Lektion geschafft!' })
  for (let guard = 0; guard < 80 && !(await done.isVisible()); guard++) {
    const heading = (await page.getByRole('heading', { level: 2 }).textContent())!
    await answerSomehow(page, heading)
    await page.getByRole('button', { name: 'Prüfen' }).click()
    await expect(page.getByRole('status')).toContainText(/Richtig!|Nicht ganz\./)
    await page.getByRole('button', { name: 'Weiter' }).click()
  }

  await expect(done).toBeVisible()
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
