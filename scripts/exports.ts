import { selectChoice } from './select.ts'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { presets, type Preset } from '../src/artwork.ts'
import { styles, type Style } from '../src/layout.ts'

// Keep the full set of 4K checks in memory only. Save a single example per other format.
const examples: Record<Exclude<Preset['id'], '4k'>, Style> = {
  linkedin: 'realism',
  x: 'pixel',
  social: 'illustrated',
  square: 'atlas',
  hd: 'realism',
  mobile: 'pixel',
  readme: 'illustrated',
}
const capture = process.argv.includes('--capture')
const directory = new URL('../docs/run-02/exports/', import.meta.url)
if (capture) await mkdir(directory, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome' })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  const base = server.resolvedUrls!.local[0]
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(15000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route(/^https?:/, (route) => {
    if (route.request().url().startsWith(base)) return route.continue()
    errors.push('External request to ' + route.request().url())
    return route.abort()
  })

  await page.goto(base + '?demo=nassabd&count=8&still')
  await page.waitForSelector('main[data-ready=true]')
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  const original = page.url()
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read'])
  await page.click('#export')
  assert.equal(await page.inputValue('#quantity'), '8')
  console.log('Chrome', browser.version(), '· NassAbd · 8 planets')

  async function download(preset: Preset, style: Style) {
    await page.waitForSelector('#download:enabled')
    assert.equal(await page.locator('.art-tabs [aria-pressed=true]').getAttribute('data-style'), style)
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download')])
    const name = file.suggestedFilename()
    assert.equal(name, 'gituniverse-nassabd-' + style + '-' + preset.id + '.png')
    const png = await readFile(await file.path())
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', name)
    assert.equal(png.readUInt32BE(16), preset.width, name)
    assert.equal(png.readUInt32BE(20), preset.height, name)
    return { name, png }
  }

  for (const preset of presets) {
    await selectChoice(page, 'format', preset.id)
    if (preset.id === 'readme') {
      await page.waitForSelector('#download:enabled')
      await page.click('#markdown')
      await page.waitForSelector('#studio-status:text("Markdown copied")')
      const snippet = await page.evaluate(() => navigator.clipboard.readText())
      assert.equal(snippet, '![NassAbd on GitUniverse](./gituniverse-nassabd-illustrated-readme.png)')
    }
    const first = new Map<Style, Buffer>()
    // Cycle through every style before repeating, so every PNG comes from a fresh composition.
    for (const pass of [1, 2]) {
      for (const style of styles) {
        const start = performance.now()
        await page.click('.art-tabs [data-style="' + style + '"]')
        const { name, png } = await download(preset, style)
        const elapsed = Math.round(performance.now() - start)
        if (pass === 1) {
          assert.ok(![...first.values()].some((other) => png.equals(other)), 'Duplicate style in ' + name)
          first.set(style, png)
          continue
        }
        assert.ok(png.equals(first.get(style)!), 'Recomposed PNG changed for ' + name)
        const save = capture && preset.id !== '4k' && examples[preset.id] === style
        if (save) await writeFile(new URL(name, directory), png)
        console.log(
          name,
          preset.width + '×' + preset.height,
          png.length,
          'bytes',
          elapsed,
          'ms',
          save ? 'saved' : 'matched',
        )
      }
    }

    if (preset.guides.length) {
      assert.equal(await page.locator('#guides span').count(), preset.guides.length)
      await page.uncheck('#overlay')
      assert.equal(await page.locator('#guides span').count(), 0)
      const { png } = await download(preset, 'illustrated')
      assert.ok(png.equals(first.get('illustrated')!), 'Preview guides changed the PNG')
      await page.check('#overlay')
    }
    if (preset.id === 'social') {
      const baseline = first.get('illustrated')!
      for (const id of ['username', 'stats', 'names', 'paths', 'signature']) {
        const control = page.locator('label:has(#' + id + ')')
        await control.click()
        const { png } = await download(preset, 'illustrated')
        assert.ok(!baseline.equals(png), id + ' had no effect')
        await control.click()
      }
      await page.press('#quantity', 'ArrowLeft')
      assert.equal(await page.inputValue('#quantity'), '7')
      assert.ok(!baseline.equals((await download(preset, 'illustrated')).png), 'Count had no effect')
      await page.press('#quantity', 'ArrowRight')
      assert.ok(
        baseline.equals((await download(preset, 'illustrated')).png),
        'Restoring settings changed the PNG',
      )
    }
  }

  await page.press('#download', 'Escape')
  await page.waitForSelector('#studio', { state: 'hidden' })
  assert.equal(page.url(), original)
  assert.equal(await page.inputValue('#count'), '8')
  assert.equal(await page.locator('nav [aria-pressed=true]').getAttribute('data-style'), 'realism')
  assert.deepEqual(errors, [])
  console.log(
    'Verified',
    presets.length * styles.length,
    'repeatable exports, preview guides, controls and zero external requests.',
  )
} finally {
  await browser.close()
  await server.close()
}
