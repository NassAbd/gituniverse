import { chromium } from 'playwright'
import { preview } from 'vite'
import { styles } from '../src/layout.ts'

const browser = await chromium.launch({ channel: 'chrome' })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls!.local[0] + '?still&style='
try {
  console.log(browser.version())
  for (const [width, height, dpr] of [
    [1440, 900, 1],
    [390, 844, 2],
  ]) {
    for (const style of styles) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr })
      await page.addInitScript(() => {
        const observer = new MutationObserver(() => {
          if (document.querySelector('main[data-ready=true]')) {
            performance.mark('first-draw')
            observer.disconnect()
          }
        })
        observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] })
      })
      await page.goto(url + style)
      await page.waitForSelector('main[data-ready=true]')
      const result = await page.evaluate(async () => {
        const canvas = document.querySelector<HTMLCanvasElement>('#view')!
        const slider = document.querySelector<HTMLInputElement>('#count')!
        function adjust(count: number) {
          const start = performance.now()
          slider.value = String(count)
          slider.dispatchEvent(new Event('input'))
          return Math.round(performance.now() - start)
        }
        const tick = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))
        const sample = async () => {
          const times = []
          let last = await tick()
          for (let i = 0; i < 60; i++) {
            const now = await tick()
            times.push(now - last)
            last = now
          }
          times.sort((a, b) => a - b)
          return [Math.round(60000 / times.reduce((a, b) => a + b)), Number(times[56].toFixed(1))]
        }
        const first = Math.round(performance.getEntriesByName('first-draw')[0].startTime)
        const build = adjust(8)
        const start = performance.now()
        await new Promise((resolve) => canvas.toBlob(resolve))
        const encode = Math.round(performance.now() - start)
        document.querySelector<HTMLButtonElement>('#playback')!.click()
        const eight = await sample()
        const resize = [adjust(26)]
        const full = await sample()
        for (let i = 0; i < 2; i++) {
          adjust(8)
          await tick()
          resize.push(adjust(26))
          await tick()
        }
        const profiles = document.querySelector<HTMLSelectElement>('#fixture')!
        profiles.value = 'many'
        profiles.dispatchEvent(new Event('change'))
        const startLoad = performance.now()
        while (!document.querySelector('main[data-ready=true]')) {
          if (performance.now() - startLoad > 5000) throw new Error('Dense fixture did not load')
          await tick()
        }
        const max = adjust(Number(slider.max))
        const dense = await sample()
        return { first, build, encode, eight, resize, full, max, dense }
      })
      console.log(width, dpr, style, result)
      await page.close()
    }
  }
} finally {
  await server.close()
  await browser.close()
}
