import assert from 'node:assert/strict'
import { chromium, type Page } from 'playwright'
import { preview } from 'vite'
import { styles } from '../src/layout.ts'
import { demos } from '../src/links.ts'

const samples = [
  ['zero', 0],
  ['nassabd', 8],
  ['nassabd', 26],
  ['many', 50],
  ['many', 107],
  ['benchmark', 300],
] as const
const quick = process.argv.includes('--quick')
const browser = await chromium.launch({ channel: 'chrome' })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls!.local[0]

// Keep the synthetic input stable. Exercise three real pagination steps in the
// application without allowing any browser traffic outside the local preview.
const synthetic = Array.from({ length: 300 }, (_, i) => {
  const name = 'project-' + String(i + 1).padStart(3, '0')
  return {
    id: 700_000_000 + i,
    name,
    html_url: 'https://github.com/benchmark/' + name,
    size: (i * 15233) % 215000,
    language: 'TypeScript',
    archived: i % 12 === 0,
    fork: i % 7 === 0,
    forks_count: i % 5,
    stargazers_count: i % 42,
    description: null,
  }
})

async function offline(page: Page) {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(base).origin || url.protocol === 'blob:') return route.continue()
    if (url.origin !== 'https://api.github.com') return route.abort()
    const headers: Record<string, string> = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Link',
    }
    if (url.pathname === '/users/benchmark') {
      return route.fulfill({ headers, json: { id: 412, login: 'benchmark', public_repos: synthetic.length } })
    }
    if (url.pathname !== '/users/benchmark/repos') return route.abort()
    const n = Number(url.searchParams.get('page') ?? 1)
    if (n < 3) {
      url.searchParams.set('page', String(n + 1))
      headers.Link = '<' + url.href + '>; rel="next"'
    }
    return route.fulfill({ headers, json: synthetic.slice((n - 1) * 100, n * 100) })
  })
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (document.querySelector('main[data-ready=true]')) {
        performance.mark('first-draw')
        observer.disconnect()
      }
    })
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] })
  })
}

// Runs in Chrome. The slider measures synchronous redraw submission. Frame
// intervals include browser scheduling and are independent of any UI counter.
async function measure(count: number) {
  const slider = document.querySelector<HTMLInputElement>('#count')!
  const playback = document.querySelector<HTMLButtonElement>('#playback')!
  if (slider.valueAsNumber !== count) throw new Error('Unexpected count ' + slider.value + ' for ' + count)
  const firstMs = Math.round(performance.getEntriesByName('first-draw')[0].startTime)
  const tick = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))
  function adjust(n: number) {
    const start = performance.now()
    slider.value = String(n)
    slider.dispatchEvent(new Event('input', { bubbles: true }))
    return performance.now() - start
  }
  const builds: number[] = []
  if (count > 0) {
    for (let i = 0; i < 3; i++) {
      adjust(count === 8 ? 1 : 8)
      await tick()
      builds.push(adjust(count))
      await tick()
    }
  }
  const sliderMs = builds.length ? Math.round(builds.sort((a, b) => a - b)[1]) : null
  const playing = !playback.disabled
  if (playing) playback.click()
  const times: number[] = []
  let last = await tick()
  for (let i = 0; i < 60; i++) {
    const now = await tick()
    times.push(now - last)
    last = now
  }
  if (playing) playback.click()
  times.sort((a, b) => a - b)
  return {
    firstMs,
    sliderMs,
    playing,
    fps: Math.round(60000 / times.reduce((a, b) => a + b, 0)),
    p95Ms: Number(times[56].toFixed(1)),
    maxMs: Number(times[59].toFixed(1)),
    over33ms: times.filter((t) => t > 33).length,
  }
}

// Include the Studio's preview debounce and PNG encoding. File transfer and
// saving are outside this sample. The final canvas is also the preview.
async function artwork() {
  const start = performance.now()
  document.querySelector<HTMLButtonElement>('#export')!.click()
  const canvas = document.querySelector<HTMLCanvasElement>('#art')!
  const button = document.querySelector<HTMLButtonElement>('#download')!
  while (button.disabled || canvas.width !== 1200 || canvas.height !== 630) {
    if (performance.now() - start > 10_000) throw new Error('Studio preview did not finish')
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
  const ready = performance.now()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob || blob.size === 0) throw new Error('Studio image could not be encoded')
  return { studioMs: Math.round(ready - start), encodeMs: Math.round(performance.now() - ready) }
}

try {
  console.log(
    'Chrome',
    browser.version(),
    '60 intervals per row. Times in ms. Narrow view uses desktop hardware.',
  )
  for (const [width, height, dpr] of [
    [1440, 900, 1],
    [390, 844, 2],
  ]) {
    if (quick && dpr !== 1) continue
    for (const style of styles) {
      if (quick && style !== 'pixel') continue
      for (const [profile, count] of samples) {
        const page = await browser.newPage({
          viewport: { width, height },
          deviceScaleFactor: dpr,
          serviceWorkers: 'block',
        })
        page.setDefaultTimeout(10_000)
        const errors: string[] = []
        page.on('pageerror', (err) => errors.push(err.message))
        await offline(page)
        const target = profile === 'benchmark' ? 'user=benchmark' : 'demo=' + profile
        await page.goto(base + '?still&style=' + style + '&count=' + count + '&' + target)
        await page.waitForSelector('main[data-ready=true]')
        assert.equal(await page.textContent('#login'), profile === 'benchmark' ? profile : demos[profile])
        assert.equal(await page.getAttribute('nav [aria-pressed=true]', 'data-style'), style)
        const result = await page.evaluate(measure, count)
        const studio = count === 26 || count === 300 ? await page.evaluate(artwork) : {}
        assert.deepEqual(errors, [])
        console.log(JSON.stringify({ width, height, dpr, style, profile, count, ...result, ...studio }))
        await page.close()
      }
    }
  }
} finally {
  await server.close()
  await browser.close()
}
