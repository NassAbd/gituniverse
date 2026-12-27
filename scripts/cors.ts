import { chromium } from 'playwright'
import { createServer } from 'vite'

// Opt-in, separate from the offline checks. Two simple public requests.
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
try {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    await page.goto(server.resolvedUrls!.local[0] + 'fixtures/zero.json')
    console.log(browser.version(), page.url())
    for (const suffix of ['', '/repos?type=owner&per_page=5']) {
      const result = await page.evaluate(async (path) => {
        const response = await fetch('https://api.github.com/users/NassAbd' + path, {
          credentials: 'omit',
          headers: { Accept: 'application/vnd.github+json' },
        })
        const data = await response.json()
        return {
          status: response.status,
          type: response.type,
          date: response.headers.get('date'),
          loginOrCount: Array.isArray(data) ? data.length : data.login,
          link: response.headers.get('link'),
          remaining: response.headers.get('x-ratelimit-remaining'),
        }
      }, suffix)
      console.log(result)
      if (
        result.status !== 200 ||
        result.type !== 'cors' ||
        result.remaining === null ||
        (suffix ? result.loginOrCount !== 5 || !result.link : result.loginOrCount !== 'NassAbd')
      ) {
        throw new Error('Unexpected public response')
      }
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
