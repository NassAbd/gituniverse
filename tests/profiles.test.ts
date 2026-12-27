import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Profiles, type ProfileOptions } from '../src/profiles.ts'
import type { Get } from '../src/github.ts'

function memory() {
  const rows = new Map<string, string>()
  return {
    getItem: (key: string) => rows.get(key) ?? null,
    setItem: (key: string, value: string) => {
      rows.set(key, value)
    },
    removeItem: (key: string) => {
      rows.delete(key)
    },
    rows,
  }
}

function stub(url: string) {
  const login = new URL(url).pathname.split('/')[2]
  return url.includes('/repos?') ? Response.json([]) : Response.json({ login, id: 21, public_repos: 0 })
}

function setup(options: ProfileOptions = {}) {
  const calls: string[] = []
  const storage = memory()
  let now = 1_900_000_000_000
  const get: Get = async (url) => {
    calls.push(url)
    return stub(url)
  }
  const create = (overrides: ProfileOptions = {}) =>
    new Profiles({ get, storage, now: () => now, ...options, ...overrides })
  return {
    calls,
    storage,
    create,
    advance: (duration: number) => {
      now += duration
    },
  }
}

test('reuses live profiles across reloads and refreshes only on expiry or explicit action', async () => {
  const { create, calls, advance } = setup()
  const first = await create().open('NassAbd')
  assert.equal(first.source, 'live')
  const count = calls.length
  const next = create()
  advance(86_400_000 - 1)
  assert.equal((await next.open('https://github.com/nassabd')).source, 'cache')
  assert.equal(calls.length, count)
  advance(1)
  assert.equal(next.cached('NASSABD')?.source, 'stale')
  assert.equal(calls.length, count)
  assert.equal((await next.open('NassAbd')).source, 'live')
  assert.equal((await next.open('NassAbd', true)).source, 'live')
  assert.equal(calls.length, 3 * count)
})

test('maintains bounded recent history ordered by most recent local or live selection', async () => {
  const { create, storage } = setup({ capacity: 2 })
  const profiles = create()
  await profiles.open('one')
  await profiles.open('two')
  profiles.cached('ONE')
  await profiles.open('three')
  assert.deepEqual(
    create()
      .history()
      .map((x) => x.fixture.user.login),
    ['three', 'one'],
  )
  storage.setItem('another-app', 'safe')
  profiles.clear()
  assert.deepEqual(profiles.history(), [])
  assert.deepEqual(create().history(), [])
  assert.equal(storage.getItem('another-app'), 'safe')
})

test('treats broken or inaccessible storage as a cache miss and keeps an in-memory copy', async () => {
  const { create, storage } = setup()
  await create().open('saved')
  const key = [...storage.rows.keys()][0]
  for (const entry of ['{broken', '{}', '[{"name":"broken"}]', '[null,5,false]']) {
    storage.setItem(key, entry)
    assert.deepEqual(create().history(), [])
  }
  const fail = () => {
    throw new Error('private browsing')
  }
  const profiles = create({ storage: { getItem: fail, setItem: fail, removeItem: fail } })
  await profiles.open('grace')
  assert.equal((await profiles.open('grace')).source, 'cache')
  profiles.clear()
  assert.equal(profiles.history().length, 0)
})

test('coalesces repeated calls and cancels superseded searches even with a late response', async () => {
  let resolve!: (response: Response) => void
  const deferred = new Promise<Response>((done) => {
    resolve = done
  })
  const calls: string[] = []
  let signal: AbortSignal | undefined
  const profiles = new Profiles({
    storage: null,
    get: async (url, options) => {
      calls.push(url)
      if (url.endsWith('/old')) {
        signal = options.signal ?? undefined
        return deferred
      }
      return stub(url)
    },
  })
  const old = profiles.open('old')
  const same = profiles.open('OLD')
  assert.equal(calls.length, 1)
  const canceled = Promise.all([old, same].map((item) => assert.rejects(item, { name: 'AbortError' })))
  const latest = await profiles.open('latest')
  assert.ok(signal?.aborted)
  resolve(stub(calls[0]))
  await canceled
  assert.equal(latest.fixture.user.login, 'latest')
  assert.equal(profiles.history().length, 1)
  assert.equal(profiles.cached('old'), undefined)
})

test('manual cancellation never promotes a late response to history', async () => {
  const profiles = setup().create()
  const pending = profiles.open('late')
  profiles.cancel()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.deepEqual(profiles.history(), [])
})

test('network failure shows a saved stale profile with a warning and hides technical details', async () => {
  const { create, advance } = setup({ ttl: 500 })
  await create().open('cached')
  advance(501)
  const unavailable = create({
    get: async () => {
      throw new TypeError('internal network trace')
    },
  })
  const saved = await unavailable.open('CACHED')
  assert.equal(saved.source, 'stale')
  assert.match(saved.warning!, /saved|cache/i)
  assert.doesNotMatch(saved.warning!, /internal network trace/)
  await assert.rejects(unavailable.open('unknown'), /connect|network|offline/i)
})

test('primary and secondary cooldowns protect quota while cached data stays available', async () => {
  for (const { status, headers, wait } of [
    {
      status: 403,
      headers: new Headers({
        'X-RateLimit-Limit': '60',
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': '1900000060',
      }),
      wait: 60,
    },
    { status: 429, headers: new Headers({ 'Retry-After': '75' }), wait: 75 },
    { status: 403, headers: new Headers(), wait: 60 },
  ]) {
    const { create, advance } = setup()
    await create().open('saved')
    let calls = 0
    const profiles = create({
      get: async (url) => (++calls === 1 ? new Response(null, { status, headers }) : stub(url)),
    })
    await assert.rejects(profiles.open('quota'), /GitHub/)
    assert.equal(profiles.quota?.blockedUntil, 1_900_000_000_000 + wait * 1000)
    if (headers.has('X-RateLimit-Limit')) assert.equal(profiles.quota?.limit, 60)
    advance(wait * 1000 - 1)
    await assert.rejects(profiles.open('another'), /GitHub/)
    assert.equal((await profiles.open('saved')).source, 'cache')
    assert.equal(calls, 1)
    advance(1)
    assert.equal((await profiles.open('another')).source, 'live')
  }
})

test('keeps partial data usable with visible warnings after an interrupted second page', async () => {
  const queue = [
    Response.json({ login: 'sample', id: 21, public_repos: 2 }),
    Response.json(
      [
        {
          name: 'repo',
          html_url: 'https://github.com/sample/repo',
          id: 41,
          fork: false,
          archived: false,
          size: 5,
          forks_count: 0,
          stargazers_count: 0,
        },
      ],
      { headers: { Link: '<https://api.github.com/user/21/repos?page=2>; rel="next"' } },
    ),
    new Response(null, { status: 429, headers: { 'Retry-After': '125' } }),
  ]
  const profiles = new Profiles({ storage: null, get: async () => queue.shift()! })
  const partial = await profiles.open('sample')
  assert.equal(partial.fixture.repos.length, 1)
  assert.match(partial.warning!, /1 of 2/)
  assert.match(partial.warning!, /125 seconds/)
  assert.ok(profiles.cached('sample')?.warning)
})

test('successful last request still warns and blocks subsequent live searches through reset', async () => {
  const { create } = setup()
  let calls = 0
  const profiles = create({
    get: async () => {
      calls++
      return Response.json(
        { login: 'last', id: 10, public_repos: 0 },
        {
          headers: {
            'X-RateLimit-Limit': '60',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': '1900000060',
          },
        },
      )
    },
  })
  const result = await profiles.open('last')
  assert.equal(result.source, 'live')
  assert.match(result.warning!, /quota.*UTC/i)
  await assert.rejects(profiles.open('another'), /quota/i)
  assert.equal(calls, 1)
})

test('keeps recent profiles in memory and persists a fitting prefix under a tight storage quota', async () => {
  const storage = memory()
  const profiles = new Profiles({
    get: async (url) => stub(url),
    storage: {
      ...storage,
      setItem: (key, raw) => {
        if (JSON.parse(raw).length > 1) throw new DOMException('No space', 'QuotaExceededError')
        storage.setItem(key, raw)
      },
    },
  })
  await profiles.open('first')
  await profiles.open('second')
  assert.equal(profiles.history().length, 2)
  const restored = new Profiles({ storage })
  assert.deepEqual(
    restored.history().map((s) => s.fixture.user.login),
    ['second'],
  )
})

test('an aborted second page never caches the validated first page as a partial profile', async () => {
  const profiles = new Profiles({
    storage: null,
    get: async (url) => {
      if (url.endsWith('/sample')) return Response.json({ id: 42, login: 'sample', public_repos: 2 })
      if (url.includes('page=2')) {
        profiles.cancel()
        return new Response(null, { status: 429 })
      }
      return Response.json(
        [
          {
            name: 'repo',
            html_url: 'https://github.com/sample/repo',
            id: 41,
            fork: false,
            archived: false,
            size: 5,
            forks_count: 0,
            stargazers_count: 0,
          },
        ],
        { headers: { Link: '<https://api.github.com/user/42/repos?page=2>; rel="next"' } },
      )
    },
  })
  await assert.rejects(profiles.open('sample'), { name: 'AbortError' })
  assert.deepEqual(profiles.history(), [])
  assert.equal(profiles.quota?.blockedUntil, undefined)
})
