import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { selectChoice } from './select.ts'
import { makeSystem, orders, isSort } from '../src/system.ts'
import { layout, position } from '../src/layout.ts'
import { parseFixture } from '../src/github.ts'
import raw from '../public/fixtures/nassabd.json' with { type: 'json' }

const capture = process.argv.includes('--capture')
const browser = await chromium.launch({ channel: 'chrome' })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  const base = server.resolvedUrls!.local[0]
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route('https://api.github.com/**', (r) => {
    errors.push(r.request().url())
    return r.abort()
  })
  async function visit(query = '') {
    await page.goto(base + '?still&' + query)
    await page.waitForSelector('main[data-ready=true]')
  }
  async function shot(key: string) {
    if (capture)
      await page.screenshot({ path: 'docs/run-02-1/' + key + '.jpg', quality: 90, animations: 'disabled' })
  }
  async function box(id: string) {
    const r = await page.locator(id).boundingBox()
    assert.ok(r)
    return r
  }
  const fixture = parseFixture(raw)
  await visit()
  assert.equal(await page.textContent('#order'), 'Recently updated')
  await page.click('#profile')
  await shot('profile')
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#profile').evaluate((e) => e === document.activeElement))
  await page.press('#sort', 'ArrowDown')
  await shot('sorting')
  assert.ok((await box('#sort-choices')).y < (await box('#sort')).y)
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#order'), 'Alphabetical')
  await page.reload()
  await page.waitForSelector('main[data-ready=true]')
  assert.equal(await page.textContent('#order'), 'Alphabetical')
  await visit('sort=stars&count=2')
  assert.equal(await page.textContent('#order'), 'Most starred')
  for (const key of Object.keys(orders)) {
    assert.ok(isSort(key))
    await selectChoice(page, 'sort', key)
    const expected = makeSystem(fixture, key).planets.slice(0, 2)
    await page.press('#view', 'ArrowRight')
    assert.equal(await page.textContent('aside h2'), expected[0].repo.name)
    await page.click('#next')
    assert.equal(await page.textContent('aside h2'), expected[1].repo.name)
    await page.click('#next')
    assert.equal(await page.textContent('aside h2'), expected[0].repo.name)
    await page.click('#close')
  }
  await visit('sort=stars&count=8')
  await page.click('#export')
  await page.waitForSelector('#download:enabled')
  await page.click('#format')
  await shot('format')
  await page.keyboard.press('Escape')
  assert.ok(await page.isVisible('#studio'))
  await page.click('#format')
  await page.click('#studio-title')
  assert.equal(await page.isVisible('#format-choices'), false)
  await page.keyboard.press('Escape')
  await page.press('#view', 'ArrowRight')
  const baseline = await Promise.all(['aside', '#prev', '#next'].map(box))
  const planets = makeSystem(fixture, 'stars').planets.slice(0, 8)
  const frame = layout(1440, 820, planets)
  for (const [i, p] of planets.entries()) {
    if (i) await page.mouse.click(baseline[2].x + 20, baseline[2].y + 20)
    assert.equal(await page.textContent('aside h2'), p.repo.name)
    assert.deepEqual(await Promise.all(['aside', '#prev', '#next'].map(box)), baseline)
    if (i === 0) await shot('description')
    if (i === 1) await shot('empty-description')
    const body = position(frame, i, 0)
    if (body.x < 200) await shot('opposite-side')
    if (
      body.x > baseline[0].x &&
      body.y + 80 > baseline[0].y &&
      body.y + 80 < baseline[0].y + baseline[0].height
    ) {
      const x = baseline[0].x - body.radius * (p.rings ? 2.2 : 1.15) - 12
      await page.mouse.click(x, body.y + 80)
      assert.equal(
        await page.textContent('aside h2'),
        p.repo.name,
        'Visible shifted disc remains hit-testable',
      )
      await shot('camera')
    }
  }
  console.log('Fixed desktop rectangles', JSON.stringify(baseline))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>('#view')?.width === 390)
  const sheet = await box('aside'),
    toolbar = await box('.controls')
  assert.ok(sheet.y + sheet.height < toolbar.y)
  const next = await box('#next')
  await page.click('#next')
  assert.deepEqual(await box('#next'), next)
  await shot('mobile')
  await page.click('#close')
  await page.click('#sort')
  const menu = await box('#sort-choices')
  assert.ok(menu.x >= 0 && menu.x + menu.width <= 390)
  await page.keyboard.press('Escape')
  const records = raw.repos.slice(0, 3).map((r, i) => {
    const name = ['a', 'long-project-name-'.repeat(5) + 'end', 'short'][i]
    return {
      ...r,
      name,
      html_url: 'https://github.com/NassAbd/' + name,
      description: [null, 'A long description. '.repeat(60), 'Short description'][i],
    }
  })
  await page.route('**/fixtures/nassabd.json', (r) =>
    r.fulfill({ json: { user: { ...raw.user, public_repos: 3 }, repos: records } }),
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await visit('sort=name&count=3')
  await page.press('#view', 'ArrowRight')
  const controls = await Promise.all(['aside', '#prev', '#next'].map(box))
  await page.click('#next')
  assert.equal(await page.textContent('aside h2'), records[1].name)
  assert.ok(await page.locator('.repo-notes').evaluate((e) => e.scrollHeight > e.clientHeight))
  await page.locator('.repo-notes').evaluate((e) => {
    e.scrollTop = e.scrollHeight
  })
  assert.deepEqual(await Promise.all(['aside', '#prev', '#next'].map(box)), controls)
  await page.click('#next')
  assert.equal(await page.textContent('aside h2'), 'short')
  assert.deepEqual(await Promise.all(['aside', '#prev', '#next'].map(box)), controls)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
