import { selectChoice } from './select.ts'
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { layout, position, styles } from '../src/layout.ts'
import { parseFixture } from '../src/github.ts'
import { makeSystem } from '../src/system.ts'
import raw from '../public/fixtures/nassabd.json' with { type: 'json' }
import few from '../public/fixtures/few.json' with { type: 'json' }
import dense from '../public/fixtures/many.json' with { type: 'json' }

const capture = process.argv.includes('--capture')
const live = process.argv.includes('--live')
const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
    ? firefox
    : chromium
const browser = await engine.launch(
  engine === chromium ? { channel: 'chrome' } : { executablePath: process.env.BROWSER_PATH },
)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls!.local[0]
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(7500)
  const errors: string[] = []
  const calls: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (
      !req.url().startsWith(base) &&
      !req.url().startsWith('blob:') &&
      !req.url().startsWith('https://api.github.com/')
    )
      errors.push(req.url())
  })
  const wait = async () => page.waitForSelector('main[data-ready=true]')
  const shot = async (name: string) => {
    if (!capture) return
    await page.mouse.move(1, 1)
    await page.evaluate(() => {
      ;(document.activeElement as HTMLElement)?.blur()
    })
    await page.screenshot({
      path: 'docs/run-02/screens/' + name + '.jpg',
      quality: 92,
      animations: 'disabled',
    })
  }
  async function visit(query = '') {
    await page.goto(base + query)
    await wait()
  }
  const style = async (key: string) => {
    await page.click('nav [data-style="' + key + '"]')
    await page.waitForSelector('main[data-theme="' + key + '"]')
  }
  async function submit(name: string) {
    await page.fill('#query', name)
    await page.press('#query', 'Enter')
    await wait()
  }
  const demo = async (key: string) => {
    await page.click('#profile')
    await page.click('[data-demo="' + key + '"]')
    await wait()
  }
  await page.route('https://api.github.com/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    assert.equal(req.method(), 'GET')
    assert.ok(!req.headers().authorization)
    calls.push(url.pathname)
    if (live && /^\/users\/NassAbd(\/repos)?$/.test(url.pathname) && calls.length <= 2)
      return route.continue()
    const login = url.pathname.split('/')[2]
    if (login === 'missing') return route.fulfill({ status: 404, json: {} })
    if (login === 'limited')
      return route.fulfill({
        status: 429,
        headers: { 'retry-after': '90', 'access-control-expose-headers': 'Retry-After' },
        json: {},
      })
    const test = login === 'mono'
    const fixture = login.toLowerCase() === 'octocat' ? few : raw
    if (!url.pathname.endsWith('/repos'))
      return route.fulfill({ json: test ? { id: 9145, login, public_repos: 50 } : fixture.user })
    const repos = test
      ? Array.from({ length: 50 }, (_, i) => ({
          ...raw.repos[i % raw.repos.length],
          id: 96001 + i,
          language: 'Python',
          name: 'module-' + i,
          html_url: 'https://github.com/mono/module-' + i,
        }))
      : fixture.repos
    return route.fulfill({
      json: repos.map((repo, i) => ({
        ...repo,
        created_at: new Date(2020, 0, i + 1).toISOString(),
        updated_at: new Date(2022, 1, i + 1).toISOString(),
      })),
    })
  })
  console.log(engine.name(), browser.version())
  await visit()
  assert.equal(await page.locator('i[data-lucide]').count(), 0, 'Every toolbar icon must render')
  assert.equal(await page.getAttribute('#playback', 'aria-label'), 'Play')
  assert.equal(await page.textContent('#source'), 'Demo')
  assert.equal(await page.locator('#reset,#fps').count(), 0)
  if (live) {
    await submit('NassAbd')
    console.log(await page.textContent('#status'), await page.textContent('#total'))
    assert.equal(await page.textContent('#source'), 'Live')
    await shot('live')
    await style('pixel')
    await submit('nassabd')
    assert.equal(await page.textContent('#source'), 'Saved')
    assert.equal(calls.length, 2)
  } else {
    for (const mode of styles) {
      await style(mode)
      await shot(mode)
    }
    await style('realism')
    const sample = makeSystem(parseFixture(raw), 'updated').planets.slice(0, 8)
    const { x, y } = position(layout(1440, 820, sample), 0, 0)
    await page.locator('#view').click({ position: { x, y } })
    assert.equal(await page.textContent('aside h2'), sample[0].repo.name)
    await page.click('#next')
    await shot('inspector')
    await style('pixel')
    assert.equal(await page.textContent('aside h2'), sample[1].repo.name)
    await page.keyboard.press('ArrowLeft')
    assert.equal(await page.textContent('aside h2'), sample[0].repo.name)
    await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('aside'), false)
    for (const key of ['orbits', 'labels']) {
      await page.click('#' + key)
      assert.equal(await page.getAttribute('#' + key, 'aria-pressed'), 'false')
      await page.click('#' + key)
    }
    await page.click('#playback')
    assert.equal(await page.getAttribute('#playback', 'aria-label'), 'Pause')
    await page.click('#playback')
    if (await page.isVisible('#fullscreen')) {
      await page.click('#fullscreen')
      await page.waitForFunction(() => !!document.fullscreenElement)
      await page.click('#fullscreen')
      await page.waitForFunction(() => !document.fullscreenElement)
    }
    await page.click('#info')
    assert.ok(
      await page
        .locator('#about p')
        .evaluateAll((nodes) => nodes.every((node) => node.scrollHeight <= node.clientHeight + 1)),
      'About paragraphs must be readable without nested scroll areas',
    )
    await shot('about')
    await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('#about'), false)
    await page.click('#browse')
    await page.fill('#filter', raw.repos[0].name)
    await page.locator('#results button').first().click()
    assert.equal(await page.textContent('aside h2'), raw.repos[0].name)
    await page.keyboard.press('Escape')
    await page.locator('#count').press('End')
    for (const mode of ['realism', 'pixel']) {
      await style(mode)
      await shot('after-' + mode)
    }
    await page.route('**/fixtures/few.json', (route) => route.abort(), { times: 1 })
    await demo('few')
    assert.equal(await page.textContent('#login'), 'NassAbd')
    assert.match((await page.textContent('#status')) ?? '', /demo/i)
    await demo('few')
    assert.equal(await page.textContent('#login'), 'octocat')
    await page.press('#view', 'ArrowRight')
    assert.match(await page.innerText('#description'), /No description available\./)
    await page.keyboard.press('Escape')
    await page.locator('#count').press('Home')
    await page.locator('#count').press('ArrowRight')
    await page.locator('#count').press('ArrowRight')
    await shot('small')
    await demo('zero')
    assert.equal(await page.inputValue('#count'), '0')
    assert.equal(await page.isVisible('#empty'), true)
    await demo('many')
    await page.locator('#count').press('End')
    assert.equal(await page.inputValue('#count'), String(dense.repos.length))
    await shot('dense')
    await page.fill('#query', 'github.com/octocat')
    assert.equal(calls.length, 0)
    let resume!: () => void
    const pending = new Promise<void>((resolve) => {
      resume = resolve
    })
    await page.route(
      '**/users/octocat',
      async (route) => {
        await pending
        await route.fallback()
      },
      { times: 1 },
    )
    await page.fill('#query', 'https://github.com/octocat/')
    await Promise.all([page.waitForRequest('**/users/octocat'), page.press('#query', 'Enter')])
    await page.fill('#query', 'another-search')
    await page.click('#browse')
    assert.ok(await page.isDisabled('#share'))
    resume()
    await wait()
    assert.equal(await page.isVisible('#catalog'), false)
    assert.equal(await page.inputValue('#query'), 'another-search')
    assert.equal(await page.textContent('#source'), 'Live')
    assert.equal(calls.length, 2)
    await selectChoice(page, 'sort', 'oldest')
    await page.click('#view')
    await page.keyboard.press('ArrowRight')
    assert.match((await page.textContent('#dates')) ?? '', /Created/)
    await page.keyboard.press('Escape')
    await page.click('#labels')
    await style('atlas')
    if (engine === chromium) {
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
      await page.click('#share')
      await page.waitForSelector('#status:text("Link copied")')
      const url = await page.evaluate(() => navigator.clipboard.readText())
      assert.equal(new URL(url).searchParams.get('user'), 'octocat')
      await page.goto(url)
      await wait()
      assert.equal(await page.textContent('#source'), 'Saved')
      assert.equal(await page.getAttribute('#labels', 'aria-pressed'), 'false')
      assert.equal(await page.locator('#sort').evaluate((b) => (b as HTMLButtonElement).value), 'oldest')
      assert.equal(await page.getAttribute('main', 'data-theme'), 'atlas')
    }
    await submit('OCTOCAT')
    assert.equal(calls.length, 2)
    await page.click('#profile')
    await page.click('#refresh')
    await wait()
    assert.equal(calls.length, 4)
    await submit('missing')
    assert.equal(await page.textContent('#login'), 'octocat')
    assert.match((await page.textContent('#status')) ?? '', /not found/)
    let release!: () => void
    const hold = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route('**/users/slow', async (route) => {
      await hold
      await route.fulfill({ json: raw.user })
    })
    await page.fill('#query', 'slow')
    await Promise.all([page.waitForRequest('**/users/slow'), page.press('#query', 'Enter')])
    await page.click('#dismiss')
    release()
    await wait()
    assert.equal(await page.textContent('#login'), 'octocat')
    assert.equal(await page.textContent('#status'), '')
    await visit('?user=mono&style=realism&count=50')
    await shot('single-language')
    await page.click('#profile')
    await shot('history')
    const before = calls.length
    await page.locator('#recent button').last().click()
    await wait()
    assert.equal(await page.textContent('#login'), 'octocat')
    assert.equal(calls.length, before)
    await submit('limited')
    assert.match((await page.textContent('#status')) ?? '', /90 seconds/)
    await submit('not-saved')
    assert.equal(calls.length, before + 1)
    await submit('mono')
    assert.equal(await page.textContent('#source'), 'Saved')
    assert.equal(calls.length, before + 1)
    await page.click('#profile')
    await page.click('#clear')
    assert.equal(await page.locator('#recent button').count(), 0)
    await visit('?style=realism&still')
    await page.click('#export')
    await page.waitForSelector('#download:enabled')
    await shot('studio')
    await selectChoice(page, 'format', 'linkedin')
    await page.waitForSelector('#download:enabled')
    await shot('studio-guides')
    await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('#studio'), false)
    for (const [width, height] of [
      [1280, 720],
      [820, 1180],
      [390, 844],
      [320, 568],
      [844, 390],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(
        (w) => document.querySelector<HTMLCanvasElement>('#view')?.width === w,
        width,
      )
      await style(width === 390 ? 'pixel' : 'realism')
      const overlaps = await page.evaluate(() => {
        const boxes = [
          '.brand',
          'nav',
          '.actions',
          '#profile',
          '#search',
          '#browse',
          '.controls',
          '#fullscreen',
        ].map((id) => document.querySelector(id)!.getBoundingClientRect())
        return boxes.flatMap((b, i) =>
          boxes.flatMap((r, j) =>
            i < j &&
            Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 &&
            Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1
              ? [[i, j]]
              : [],
          ),
        )
      })
      await shot('view-' + width)
      assert.deepEqual(overlaps, [], width + 'px has overlapping controls')
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
      if (width === 390) {
        await page.click('#info')
        await page.click('#about summary')
        assert.ok(
          await page
            .locator('#about p')
            .evaluateAll((nodes) => nodes.every((node) => node.scrollHeight <= node.clientHeight + 1)),
        )
        await page.keyboard.press('Escape')
        await page.click('#export')
        await page.waitForSelector('#download:enabled')
        await shot('studio-mobile')
        await page.keyboard.press('Escape')
      }
    }
    if (engine === chromium) {
      const phone = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      })
      phone.on('pageerror', (e) => errors.push(e.message))
      await phone.route(/^https?:/, (route) => {
        if (route.request().url().startsWith(base)) return route.continue()
        errors.push('Unexpected request from phone view')
        return route.abort()
      })
      await phone.goto(base + '?demo=nassabd&style=pixel&count=8')
      await phone.waitForSelector('main[data-ready=true]')
      const { x, y } = position(layout(390, 732, sample), 0, 0)
      await phone.locator('#view').tap({ position: { x, y } })
      assert.equal(await phone.textContent('aside h2'), sample[0].repo.name)
      await phone.tap('#close')
      await phone.tap('#browse')
      await phone.locator('#results button').last().tap()
      assert.equal(await phone.inputValue('#count'), String(raw.repos.length))
      await phone.tap('#close')
      await phone.tap('#export')
      await selectChoice(phone, 'format', 'mobile')
      await phone.waitForSelector('#download:enabled')
      assert.equal(
        await phone.locator('#art').evaluate((canvas) => (canvas as HTMLCanvasElement).height),
        1920,
      )
      await phone.close()
    }
  }
  assert.deepEqual(errors, [])
  console.log('Passed. Public requests', live ? calls.length : 0, 'Mock requests', live ? 0 : calls.length)
} finally {
  await browser.close()
  await server.close()
}
