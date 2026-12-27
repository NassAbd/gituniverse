import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fetchFixture, parseFixture, type Repo } from '../src/github.ts'

const user = { id: 21, login: 'sample', public_repos: 1 }
const repo: Repo = {
  id: 31,
  name: 'uno',
  language: null,
  archived: true,
  fork: true,
  stargazers_count: 0,
  forks_count: 0,
  size: 0,
  html_url: 'https://github.com/sample/uno',
  description: null,
}

test('recorded snapshots parse offline and cover the comparison cases', async () => {
  const load = async (name: string) => {
    const url = new URL(`../public/fixtures/${name}.json`, import.meta.url)
    const fixture = parseFixture(JSON.parse(await readFile(url, 'utf8')))
    assert.equal(fixture.repos.length, fixture.user.public_repos)
    return fixture.repos
  }
  const primary = await load('nassabd')
  const few = await load('few')
  const many = await load('many')
  assert.equal((await load('zero')).length, 0)
  assert.ok(few.length > 0 && few.length < primary.length)
  assert.ok(many.length > 100)
  const all = [...primary, ...few, ...many]
  assert.ok(all.some((row) => row.language === null))
  assert.ok(all.some((row) => row.fork))
  assert.ok(all.some((row) => row.archived))
})

test('retains nulls, archives and forks but drops unrelated API fields', () => {
  const input = { user: { ...user, email: 'omit' }, repos: [{ ...repo, owner: {} }] }
  assert.deepEqual(parseFixture(input), { user, repos: [repo] })
})

test('rejects malformed or duplicate repository data before rendering', () => {
  for (const patch of [
    { language: false },
    { id: 1.5 },
    { size: -1 },
    { fork: 'true' },
    { archived: undefined },
    { html_url: 'javascript:alert(1)' },
    { private: true },
  ]) {
    assert.throws(() => parseFixture({ user, repos: [{ ...repo, ...patch }] }))
  }
  assert.throws(() => parseFixture({ user, repos: [repo, repo] }))
  assert.throws(() => parseFixture({ user: null, repos: [] }))
  assert.throws(() => parseFixture({ user, repos: {} }))
})

test('follows next links without credentials and stops at the last page', async () => {
  const next = 'https://api.github.com/user/21/repos?per_page=100&page=2'
  const other = { ...repo, id: 32, name: 'dos', html_url: 'https://github.com/sample/dos' }
  const pages = [
    Response.json({ ...user, public_repos: 2 }),
    Response.json([repo], { headers: { Link: `<${next}>; rel="next", <${next}>; rel="last"` } }),
    Response.json([other], { headers: { Link: '<https://api.github.com/first>; rel="prev"' } }),
  ]
  const calls: string[] = []
  const fixture = await fetchFixture(user.login, async (url, opts) => {
    assert.equal(opts.credentials, 'omit')
    assert.equal(new Headers(opts.headers).has('Authorization'), false)
    calls.push(url)
    const page = pages.shift()
    assert.ok(page)
    return page
  })
  assert.deepEqual(fixture.repos, [repo, other])
  assert.deepEqual(calls, [
    'https://api.github.com/users/sample',
    'https://api.github.com/users/sample/repos?type=owner&per_page=100',
    next,
  ])
})

test('zero public repos yields a star-only fixture', async () => {
  const empty = { ...user, public_repos: 0 }
  const result = await fetchFixture(user.login, async (url) =>
    Response.json(url.includes('/repos?') ? [] : empty),
  )
  assert.deepEqual(result, { user: empty, repos: [] })
})

test('rejects invalid handles and off-origin pagination links', async () => {
  await assert.rejects(
    fetchFixture('../demo', async () => assert.fail()),
    /login/i,
  )
  await assert.rejects(
    fetchFixture('sample', async (url) =>
      url.includes('/repos?')
        ? Response.json([repo], { headers: { Link: '<https://example.com/>; rel="next"' } })
        : Response.json(user),
    ),
    /pagination/i,
  )
})

test('explains inaccessible profiles, throttling and upstream failures without retries', async () => {
  const responses: [Response, RegExp][] = [
    [new Response(null, { status: 404 }), /not found/i],
    [new Response(null, { status: 429, headers: { 'Retry-After': '75' } }), /75 seconds/],
    [
      new Response(null, {
        status: 403,
        headers: {
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': '1893456000',
        },
      }),
      /2030-01-01/,
    ],
    [new Response(null, { status: 403 }), /403/],
    [new Response(null, { status: 502 }), /502/],
  ]
  for (const [response, reason] of responses) {
    let calls = 0
    await assert.rejects(
      fetchFixture('sample', async () => {
        calls++
        return response
      }),
      reason,
    )
    assert.equal(calls, 1)
  }
})
