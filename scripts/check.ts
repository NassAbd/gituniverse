import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { layout, position, styles } from '../src/layout.ts'
import { parseFixture } from '../src/github.ts'
import { makeSystem } from '../src/system.ts'
import raw from '../public/fixtures/nassabd.json' with { type: 'json' }
import dense from '../public/fixtures/many.json' with { type: 'json' }

const sample = makeSystem(parseFixture(raw)).planets.slice(0, 8)

const capture = process.argv.includes('--capture')
const browser = await chromium.launch({ channel: 'chrome' })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (!req.url().startsWith('http://127.0.0.1:') && !req.url().startsWith('blob:')) errors.push(req.url())
  })
  page.setDefaultTimeout(7500)
  await page.goto(server.resolvedUrls!.local[0] + '?still')
  const ready = async () => page.waitForSelector('main[data-ready=true]')
  await ready()
  const shot = async (name: string) => {
    if (!capture) return
    await page.mouse.move(1, 1)
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur())
    await page.screenshot({ path: 'docs/screenshots/' + name + '.png', animations: 'disabled' })
  }
  console.log(browser.version(), await page.title())
  const selectStyle = async (name: string) => {
    await page.click('[data-style="' + name + '"]')
    await ready()
    assert.equal(await page.locator('nav [aria-pressed=true]').getAttribute('data-style'), name)
  }
  const exportImage = async () => {
    const download = page.waitForEvent('download')
    await page.click('#export')
    const file = await download
    const data = await (await file.createReadStream()).toArray()
    const png = Buffer.concat(data)
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.equal(png.readUInt32BE(16), 1440)
    assert.equal(png.readUInt32BE(20), 820)
    console.log(file.suggestedFilename(), png.length)
    return png
  }
  const images = new Map<string, Buffer>()
  async function checkRepeat(style: string) {
    const first = images.get(style)!
    const second = await exportImage()
    if (first.equals(second)) return
    const diff = await page.evaluate(
      async (images) => {
        const [a, b] = await Promise.all(
          images.map(async (src) => {
            const img = new Image()
            img.src = 'data:image/png;base64,' + src
            await img.decode()
            const cvs = document.createElement('canvas')
            cvs.width = img.width
            cvs.height = img.height
            const ctx = cvs.getContext('2d')!
            ctx.drawImage(img, 0, 0)
            return ctx.getImageData(0, 0, img.width, img.height).data
          }),
        )
        const points: number[][] = []
        let total = 0,
          max = 0,
          left = 1440,
          right = 0,
          top = 820,
          bottom = 0
        for (let i = 0; i < a.length; i += 4) {
          const delta = Math.max(...a.subarray(i, i + 4).map((v, j) => Math.abs(v - b[i + j])))
          if (!delta) continue
          const x = (i / 4) % 1440,
            y = Math.floor(i / 4 / 1440)
          if (points.length < 40) points.push([x, y, ...a.subarray(i, i + 3), ...b.subarray(i, i + 3)])
          left = Math.min(left, x)
          right = Math.max(right, x)
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
          total++
          max = Math.max(max, delta)
        }
        return { total, max, left, right, top, bottom, points }
      },
      [first.toString('base64'), second.toString('base64')],
    )
    assert.fail('repeat ' + style + ' PNG mismatch ' + JSON.stringify(diff))
  }
  for (const style of styles) {
    await selectStyle(style)
    await shot(style)
    images.set(style, await exportImage())
  }
  await selectStyle('realism')
  await checkRepeat('realism')
  const { x, y } = position(layout(1440, 820, sample), 0, 0)
  await page.locator('#view').click({ position: { x, y } })
  assert.equal(await page.textContent('h2'), sample[0].repo.name)
  await page.click('#next')
  await page.mouse.move(0, 0)
  await shot('inspect')
  await selectStyle('pixel')
  assert.equal(await page.textContent('h2'), sample[1].repo.name)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.textContent('h2'), sample[0].repo.name)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('aside').isVisible(), false)
  for (const id of ['orbits', 'labels']) {
    await page.click('#' + id)
    assert.equal(await page.getAttribute('#' + id, 'aria-pressed'), 'false')
    await page.click('#' + id)
  }
  await page.click('#reset')
  await checkRepeat('pixel')
  const pick = async (key: string) => {
    await page.selectOption('#fixture', key)
    await ready()
  }
  await page.route('**/fixtures/few.json', (route) => route.abort(), { times: 1 })
  await page.selectOption('#fixture', 'few')
  await page.waitForSelector('#total:text("Unavailable")')
  await pick('nassabd')
  assert.equal(await page.textContent('#login'), 'NassAbd')
  assert.equal(await page.textContent('#total'), raw.repos.length + ' repositories')
  await pick('few')
  assert.equal(await page.textContent('#login'), 'octocat')
  await pick('zero')
  assert.equal(await page.textContent('#amount'), '0')
  assert.equal(await page.locator('#hint').isVisible(), false)
  await shot('empty')
  await pick('many')
  await page.locator('#count').press('End')
  await ready()
  assert.equal(await page.textContent('#amount'), String(dense.repos.length))
  await shot('dense')
  await pick('nassabd')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector('canvas')?.width === 390)
  await shot('mobile-pixel')
  await selectStyle('realism')
  await shot('mobile-realism')
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  await page.click('#playback')
  await page.waitForFunction(() => /^\d+ FPS$/.test(document.querySelector('#fps')!.textContent!))
  await page.click('#reset')
  assert.equal(await page.textContent('#fps'), 'Paused')
  assert.deepEqual(errors, [])
  console.log('Offline interactions, responsive layout and PNGs passed.')
  // A separate export-risk probe. It does not measure WebGL planet rendering.
  const glProbe = await page.evaluate(async () => {
    const source = document.createElement('canvas')
    source.width = source.height = 8
    document.body.appendChild(source)
    const gl = source.getContext('webgl2', { preserveDrawingBuffer: false })
    if (!gl) return 'WebGL2 unavailable'
    const sample = () => {
      const target = document.createElement('canvas').getContext('2d')!
      target.drawImage(source, 0, 0)
      return [...target.getImageData(0, 0, 1, 1).data]
    }
    gl.clearColor(1, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const immediately = sample()
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const later = sample()
    source.remove()
    return { immediately, later }
  })
  console.log('WebGL2 to 2D copy (RGBA)', glProbe)
} finally {
  await browser.close()
  await server.close()
}
