import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fetchFixture, fetchPublicProfile, normalizeLogin, parseFixture, type Repo } from '../src/github.ts'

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
  const thirdParty = [...few, ...many, ...primary.filter((row) => row.fork)]
  assert.ok(thirdParty.every((row) => row.description === null), 'Exclude third-party descriptions from demos')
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

test('normalize a username or profile URL without reaching the network', () => {
  for (const input of [
    ' Joe-1 ',
    '@Joe-1',
    'github.com/Joe-1',
    'https://www.GITHUB.com/Joe-1/?tab=repositories#readme',
  ]) {
    assert.equal(normalizeLogin(input), 'Joe-1')
  }
  for (const input of [
    '',
    'a/b',
    'user 1',
    '-bad',
    'bad-',
    'a--b',
    'a'.repeat(40),
    'https://api.github.com/name',
    'https://github.com.evil.example/user',
    'https://github.com/user/repo',
    'https://github.com/../valid',
    'https://name@github.com/user',
    'javascript:example',
    'https://github.com/',
  ]) {
    assert.throws(() => normalizeLogin(input), /username/i)
  }
})

test('accepts absent optional metadata and GitHub timestamps, validates dates and privacy', () => {
  const created_at = '2025-03-19T13:02:21Z'
  const fixture = parseFixture({
    user,
    repos: [{ ...repo, description: undefined, language: undefined, created_at, updated_at: null }],
  })
  assert.deepEqual(fixture.repos[0], { ...repo, created_at, updated_at: null })
  for (const patch of [{ created_at: 'yesterday' }, { updated_at: 3 }, { private: 'true' }]) {
    assert.throws(() => parseFixture({ user, repos: [{ ...repo, ...patch }] }))
  }
})

test('stops at three pages of 100 and reports the truncation', async () => {
  let calls = 0
  const result = await fetchPublicProfile('sample', {
    get: async (url, options) => {
      assert.equal(options.credentials, 'omit')
      assert.equal(options.referrerPolicy, 'no-referrer')
      assert.equal(new Headers(options.headers).has('Authorization'), false)
      const page = calls++
      if (page === 0) return Response.json({ ...user, public_repos: 401 })
      assert.match(url, /per_page=100/)
      const records = Array.from({ length: 100 }, (_, i) => {
        const id = page * 100 + i
        return { ...repo, id, name: 'repo' + id, html_url: 'https://github.com/sample/repo' + id }
      })
      return Response.json(records, {
        headers: {
          Link:
            '<https://api.github.com/user/21/repos?type=owner&per_page=100&page=' +
            (page + 1) +
            '>; rel="next"',
        },
      })
    },
  })
  assert.equal(calls, 4)
  assert.equal(result.fixture.repos.length, 300)
  assert.equal(result.truncated, true)
})

test('returns validated pages on interrupted pagination and rejects unrelated profile data', async () => {
  const first = () =>
    Response.json([repo], { headers: { Link: '<https://api.github.com/user/21/repos?page=2>; rel="next"' } })
  for (const last of [Response.json([repo]), Response.json({}), new Response(null, { status: 503 })]) {
    const queue = [Response.json({ ...user, public_repos: 2 }), first(), last]
    const result = await fetchPublicProfile(user.login, { get: async () => queue.shift()! })
    assert.ok(result.interruption)
    assert.deepEqual(result.fixture.repos, [repo])
  }
  await assert.rejects(fetchPublicProfile('other', { get: async () => Response.json(user) }), /profile/i)
})

test('honors quota even when a successful profile call consumed the final request', async () => {
  let calls = 0
  await assert.rejects(
    fetchPublicProfile('sample', {
      now: () => 1_000,
      get: async () => {
        calls++
        return Response.json(user, {
          headers: { 'X-RateLimit-Limit': '60', 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset': '3600' },
        })
      },
    }),
    /quota/i,
  )
  assert.equal(calls, 1)
})

test('rejects non-public visibility even when a private flag is missing', () => {
  for (const visibility of ['private', 'internal']) {
    assert.throws(() => parseFixture({ user, repos: [{ ...repo, visibility }] }))
  }
})

test('honors whichever of the two supplied wait bounds expires later', async () => {
  await assert.rejects(
    fetchPublicProfile('sample', {
      now: () => 1_000,
      get: async () =>
        new Response(null, {
          status: 403,
          headers: {
            'Retry-After': '60',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': '90',
          },
        }),
    }),
    /00:01:30 UTC/,
  )
})

test('push timestamps survive normalization separately from metadata update time', () => {
  const text = '2023-02-14T01:02:03Z'
  const fixture = {
    user: { id: 42, login: 'tester', public_repos: 1 },
    repos: [
      {
        name: 'example',
        html_url: 'https://github.com/tester/example',
        id: 10,
        size: 0,
        archived: false,
        fork: false,
        stargazers_count: 0,
        forks_count: 0,
        pushed_at: text,
        updated_at: '2025-01-01T00:00:00Z',
      },
    ],
  }
  assert.equal(parseFixture(fixture).repos[0].pushed_at, text)
  assert.throws(() => parseFixture({ ...fixture, repos: [{ ...fixture.repos[0], pushed_at: 'invalid' }] }))
})
