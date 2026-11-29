import { expect, type Page } from '@playwright/test'

// The e2e build uses the in-memory fake backend with the user paul / geheim-123.
export async function logIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Benutzername').fill('paul')
  await page.getByLabel('Passwort').fill('geheim-123')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByRole('heading', { name: 'Lernen' })).toBeVisible()
}

/** Gives some answer (not necessarily the right one), so Check can be pressed. */
export async function answerSomehow(page: Page, heading: string) {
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

/** Answers every step (some answer, not necessarily right) until the end screen with this title shows. */
export async function playToEnd(page: Page, endTitle: string) {
  const done = page.getByRole('heading', { name: endTitle })
  const check = page.getByRole('button', { name: 'Prüfen' })
  const onward = page.getByRole('button', { name: 'Weiter' })
  for (let guard = 0; guard < 80; guard++) {
    await expect(done.or(check).or(onward).first()).toBeVisible()
    if (await done.isVisible()) break
    // A card to learn from has no Check: move on.
    if (!(await check.isVisible())) {
      await onward.click()
      continue
    }
    const heading = (await page.getByRole('heading', { level: 2 }).textContent())!
    await answerSomehow(page, heading)
    await page.getByRole('button', { name: 'Prüfen' }).click()
    await expect(page.getByRole('status')).toContainText(/Richtig!|Nicht ganz\./)
    await page.getByRole('button', { name: 'Weiter' }).click()
  }
  await expect(done).toBeVisible()
}
