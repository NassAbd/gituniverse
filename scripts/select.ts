import type { Page } from 'playwright'
export async function selectChoice(page: Page, id: string, value: string) {
  await page.click('#' + id)
  await page.click('#' + id + '-choices [data-value="' + value + '"]')
}
