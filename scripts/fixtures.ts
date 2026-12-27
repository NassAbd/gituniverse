import { mkdir, writeFile } from 'node:fs/promises'
import { fetchFixture } from '../src/github.ts'

const profiles = { nassabd: 'NassAbd', few: 'octocat', zero: 'ghost', many: 'defunkt' }
const directory = new URL('../public/fixtures/', import.meta.url)
await mkdir(directory, { recursive: true })

for (const [file, login] of Object.entries(profiles)) {
  const fixture = await fetchFixture(login, async (url, options) => {
    const response = await fetch(url, options)
    const { headers, status } = response
    console.log(url, status, headers.get('date'), 'quota left', headers.get('x-ratelimit-remaining'))
    if (headers.has('link')) console.log(headers.get('link'))
    return response
  })
  if (fixture.repos.length !== fixture.user.public_repos) {
    throw new Error(
      `Count mismatch for ${login}. Check pagination and profile changes before replacing the fixture.`,
    )
  }
  // These snapshots ship with the static site. Review owner text before committing a refresh.
  for (const repo of fixture.repos) {
    if (login !== 'NassAbd' || repo.fork) repo.description = null
  }
  console.log(`${login} • ${fixture.repos.length} repositories`)
  await writeFile(new URL(`${file}.json`, directory), JSON.stringify(fixture, null, 2) + '\n')
}
