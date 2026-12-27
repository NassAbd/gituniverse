/** Public metadata shared by the anonymous API reader and offline experiments. */
export type User = { id: number; login: string; public_repos: number }

export type Repo = {
  id: number
  name: string
  language: string | null
  stargazers_count: number
  forks_count: number
  fork: boolean
  archived: boolean
  html_url: string
  description: string | null
  size: number
  created_at?: string | null
  pushed_at?: string | null
  updated_at?: string | null
}

export type Fixture = { user: User; repos: Repo[] }
export type Get = (url: string, options: RequestInit) => Promise<Response>
export type Quota = {
  limit?: number
  remaining?: number
  resetAt?: number
  retryAfter?: number
  blockedUntil?: number
}
export type PublicResult = {
  fixture: Fixture
  truncated: boolean
  interruption?: string
}
export type RequestOptions = {
  get?: Get
  signal?: AbortSignal
  now?: () => number
  onQuota?: (quota: Quota) => void
}

const api = 'https://api.github.com'
const handle = /^[a-z\d][\w-]*(?:\[bot\])?$/i
export const pageLimit = 3
export const pageSize = 100

/** Match only a username or a single GitHub profile segment. Never fetch the submitted URL. */
export function normalizeLogin(input: string) {
  const text = input.trim()
  const profile = text.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+)\/?(?:[?#]\S*)?$/i)
  const login = profile?.[1] ?? text.replace(/^@/, '')
  if (login.length > 39 || !/^[a-z\d]+(?:-[a-z\d]+)*$/i.test(login)) {
    throw new Error('Enter a GitHub username or profile URL for a valid login.')
  }
  return login
}

function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Expected GitHub metadata')
  }
  return input as Record<string, unknown>
}

function count(input: unknown): number {
  if (typeof input !== 'number' || !Number.isSafeInteger(input) || input < 0) {
    throw new Error('Invalid GitHub counter or ID')
  }
  return input
}

function nullableText(input: unknown): string | null {
  if (input == null) return null
  if (typeof input === 'string') return input
  throw new Error('Expected text or null')
}

function date(input: unknown) {
  if (input === null) return null
  if (
    typeof input !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(input) ||
    !Number.isFinite(Date.parse(input))
  )
    throw new Error('Invalid repository date')
  return input
}

/** Project both live and saved responses onto the same small allowlist. */
export function parseFixture(input: unknown): Fixture {
  const payload = record(input)
  const { id, login, public_repos } = record(payload.user)
  if (typeof login !== 'string' || !handle.test(login) || !Array.isArray(payload.repos)) {
    throw new Error('Invalid GitHub profile or repository list')
  }
  const user = { id: count(id), login, public_repos: count(public_repos) }
  const seen = new Set<number>()
  const repos = payload.repos.map((value: unknown) => {
    const row = record(value)
    const { name, html_url, archived, fork } = row
    if (
      (row.private !== undefined && row.private !== false) ||
      (row.visibility !== undefined && row.visibility !== 'public') ||
      typeof name !== 'string' ||
      !/^[\w.-]+$/.test(name) ||
      name === '.' ||
      name === '..' ||
      html_url !== `https://github.com/${login}/${name}` ||
      typeof archived !== 'boolean' ||
      typeof fork !== 'boolean'
    ) {
      throw new Error('Invalid public repository')
    }
    const repoId = count(row.id)
    if (seen.has(repoId)) throw new Error('Duplicate repository ID')
    seen.add(repoId)
    return {
      id: repoId,
      name,
      html_url,
      archived,
      fork,
      description: nullableText(row.description),
      language: nullableText(row.language),
      stargazers_count: count(row.stargazers_count),
      forks_count: count(row.forks_count),
      size: count(row.size),
      ...(row.created_at === undefined ? {} : { created_at: date(row.created_at) }),
      ...(row.pushed_at === undefined ? {} : { pushed_at: date(row.pushed_at) }),
      ...(row.updated_at === undefined ? {} : { updated_at: date(row.updated_at) }),
    }
  })
  return { user, repos }
}

function readQuota({ status, headers }: Response, now: number): Quota {
  function read(name: string) {
    const raw = headers.get(name)
    if (!raw || !/^\d{1,11}$/.test(raw)) return
    return Number(raw)
  }
  const limit = read('x-ratelimit-limit')
  const remaining = read('x-ratelimit-remaining')
  const reset = read('x-ratelimit-reset')
  const resetAt = reset === undefined ? undefined : reset * 1000
  const retryAfter = read('retry-after')
  const quota: Quota = { limit, remaining, resetAt, retryAfter }
  if (status === 403 || status === 429 || remaining === 0) {
    const retry = now + (retryAfter ?? 0) * 1000
    const reset = remaining === 0 && resetAt ? resetAt : 0
    quota.blockedUntil = Math.max(reset, retry) > now ? Math.max(reset, retry) : now + 60_000
  }
  return quota
}

export function quotaNotice(quota: Quota, now: number, status?: number) {
  const { blockedUntil, remaining, resetAt } = quota
  if (!blockedUntil || blockedUntil <= now) return
  if (remaining === 0 && resetAt === blockedUntil) {
    const reset = new Date(resetAt).toISOString().slice(0, 19).replace('T', ' ')
    return 'GitHub quota exhausted until ' + reset + ' UTC. Saved profiles are still available.'
  }
  const seconds = Math.ceil((blockedUntil - now) / 1000)
  const code = status && status >= 400 ? ' (' + status + ')' : ''
  return 'GitHub requests paused' + code + ' for ' + seconds + ' seconds. Saved profiles are still available.'
}

function nextPage(page: string, user: User, seen: Set<string>) {
  const url = URL.parse(page)
  const path = url?.pathname.toLowerCase()
  if (
    !url ||
    url.origin !== api ||
    url.username ||
    url.password ||
    seen.has(page) ||
    (path !== '/users/' + user.login.toLowerCase() + '/repos' && path !== '/user/' + user.id + '/repos')
  ) {
    throw new Error('GitHub returned an unexpected pagination link.')
  }
  seen.add(page)
}

export async function fetchPublicProfile(input: string, options: RequestOptions = {}): Promise<PublicResult> {
  const { get = fetch, signal, now = Date.now, onQuota } = options
  const login = normalizeLogin(input)
  const profile = api + '/users/' + login
  let pause: string | undefined
  async function read(url: string) {
    signal?.throwIfAborted()
    if (pause) throw new Error(pause)
    const timeout = AbortSignal.timeout(20_000)
    const active = signal ? AbortSignal.any([signal, timeout]) : timeout
    let response: Response
    try {
      response = await get(url, {
        signal: active,
        credentials: 'omit',
        headers: { Accept: 'application/vnd.github+json' },
        referrerPolicy: 'no-referrer',
      })
    } catch {
      signal?.throwIfAborted()
      throw new Error(
        timeout.aborted
          ? 'GitHub took too long to respond. Try again.'
          : 'Could not reach GitHub. Check your connection or open a saved profile.',
      )
    }
    signal?.throwIfAborted()
    if (timeout.aborted) throw new Error('GitHub took too long to respond. Try again.')
    const time = now()
    const quota = readQuota(response, time)
    onQuota?.(quota)
    pause = quotaNotice(quota, time, response.status)
    if (response.status === 404) throw new Error('Public profile not found or inaccessible.')
    if (!response.ok)
      throw new Error(
        pause ?? 'GitHub could not load this profile (' + response.status + '). Try again later.',
      )
    let data: unknown
    try {
      data = await response.json()
    } catch {
      signal?.throwIfAborted()
      throw new Error('GitHub sent an incomplete response. Try again.')
    }
    signal?.throwIfAborted()
    return { data, next: response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/i)?.[1] }
  }

  const account = await read(profile)
  let fixture: Fixture
  try {
    fixture = parseFixture({ user: account.data, repos: [] })
    if (fixture.user.login.toLowerCase() !== login.toLowerCase()) throw new Error()
  } catch {
    throw new Error('GitHub returned an unrecognized profile. Check the username and try again.')
  }
  if (fixture.user.public_repos === 0) return { fixture, truncated: false }
  const seen = new Set<string>()
  let url: string | undefined = profile + '/repos?type=owner&per_page=' + pageSize
  try {
    while (url && seen.size < pageLimit) {
      nextPage(url, fixture.user, seen)
      const page = await read(url)
      try {
        if (!Array.isArray(page.data) || page.data.length > pageSize) throw new Error()
        // Only publish a whole validated page, including checks across page boundaries.
        fixture = parseFixture({ user: fixture.user, repos: [...fixture.repos, ...page.data] })
      } catch {
        throw new Error('GitHub returned inconsistent repository data. Refresh to try again.')
      }
      url = page.next
    }
    return { fixture, truncated: !!url }
  } catch (error) {
    signal?.throwIfAborted()
    if (!fixture.repos.length || !(error instanceof Error)) throw error
    return { fixture, truncated: false, interruption: error.message }
  }
}

/** Strict reader for intentional fixture refreshes. Never persist interrupted captures. */
export async function fetchFixture(input: string, get: Get = fetch): Promise<Fixture> {
  const result = await fetchPublicProfile(input, { get })
  if (result.interruption) throw new Error(result.interruption)
  if (result.truncated) throw new Error('GitHub pagination exceeds the snapshot limit.')
  return result.fixture
}
