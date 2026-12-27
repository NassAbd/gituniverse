import {
  fetchPublicProfile,
  normalizeLogin,
  pageLimit,
  pageSize,
  parseFixture,
  quotaNotice,
  type Fixture,
  type Get,
  type Quota,
} from './github.ts'

export type Snapshot = {
  fixture: Fixture
  fetchedAt: number
  source: 'live' | 'cache' | 'stale'
  warning?: string
}

type ProfileStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type ProfileOptions = {
  storage?: ProfileStorage | null
  get?: Get
  now?: () => number
  ttl?: number
  capacity?: number
}

type Entry = Pick<Snapshot, 'fixture' | 'fetchedAt'> & {
  truncated: boolean
  interrupted: boolean
}

const storeKey = 'gituniverse:profiles:v1'
const maxRepos = pageLimit * pageSize

function browserStorage() {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

// Treat browser storage as untrusted. A damaged entry must not block other profiles.
function restore(store: ProfileStorage | null, capacity: number, now: number) {
  const entries: Entry[] = []
  try {
    const raw: unknown = JSON.parse(store?.getItem(storeKey) ?? '[]')
    if (!Array.isArray(raw)) return entries
    const seen = new Set<string>()
    for (const entry of raw.slice(0, capacity) as unknown[]) {
      if (!entry || typeof entry !== 'object' || !('fixture' in entry) || !('fetchedAt' in entry)) continue
      try {
        const { fetchedAt } = entry
        if (
          typeof fetchedAt !== 'number' ||
          !Number.isSafeInteger(fetchedAt) ||
          fetchedAt < 0 ||
          fetchedAt > now
        )
          continue
        const fixture = parseFixture(entry.fixture)
        const key = normalizeLogin(fixture.user.login).toLowerCase()
        if (fixture.repos.length > maxRepos || seen.has(key)) continue
        seen.add(key)
        entries.push({
          fixture,
          fetchedAt,
          truncated: 'truncated' in entry && entry.truncated === true,
          interrupted: 'interrupted' in entry && entry.interrupted === true,
        })
      } catch {
        continue
      }
    }
  } catch {
    // Browsers can deny storage access even when the API exists.
  }
  return entries
}

function describe(entry: Entry, source: Snapshot['source'], problem?: string): Snapshot {
  const { fixture, fetchedAt } = entry
  const n = fixture.repos.length,
    total = fixture.user.public_repos
  const notes: string[] = []
  if (problem) notes.push(problem)
  if (source === 'stale') notes.push('Showing an older saved copy. Refresh to check for changes.')
  else if (source === 'cache' && problem) notes.push('Showing a saved copy.')
  if (entry.truncated || entry.interrupted || n !== total) {
    if (n <= total) notes.push('Loaded ' + n + ' of ' + total + ' public repositories.')
    else notes.push('Loaded ' + n + ' repositories. GitHub now reports ' + total + '.')
    if (entry.truncated) notes.push('GitUniverse reads up to ' + maxRepos + ' repositories per profile.')
    else if (!problem) notes.push('Refresh to check for changes.')
  }
  return { fixture, fetchedAt, source, warning: notes.join(' ') || undefined }
}

export class Profiles {
  readonly #storage: ProfileStorage | null
  readonly #get: Get
  readonly #now: () => number
  readonly #capacity: number
  readonly #ttl: number
  #entries: Entry[]
  #pending?: { key: string; controller: AbortController; task: Promise<Snapshot> }
  #quota?: Quota

  constructor(options: ProfileOptions = {}) {
    this.#storage = options.storage === undefined ? browserStorage() : options.storage
    this.#get = options.get ?? fetch
    this.#now = options.now ?? Date.now
    this.#capacity = options.capacity ?? 20
    this.#ttl = options.ttl ?? 24 * 60 * 60 * 1000
    this.#entries = restore(this.#storage, this.#capacity, this.#now())
  }

  get quota() {
    return this.#quota
  }

  #source(entry: Entry) {
    return this.#now() - entry.fetchedAt >= this.#ttl ? 'stale' : 'cache'
  }

  #find(key: string) {
    return this.#entries.find((entry) => entry.fixture.user.login.toLowerCase() === key)
  }

  #remember(entry: Entry) {
    const key = entry.fixture.user.login.toLowerCase()
    this.#entries = [
      entry,
      ...this.#entries.filter((item) => item.fixture.user.login.toLowerCase() !== key),
    ].slice(0, this.#capacity)
    if (!this.#storage) return
    // On small quotas retain the newest fitting prefix, keeping the rest in memory.
    for (let n = this.#entries.length; n > 0; n--) {
      try {
        this.#storage.setItem(storeKey, JSON.stringify(this.#entries.slice(0, n)))
        return
      } catch (error) {
        if (!(error instanceof Error) || error.name !== 'QuotaExceededError') return
      }
    }
  }

  history(): Snapshot[] {
    return this.#entries.map((entry) => describe(entry, this.#source(entry)))
  }

  /** Explicit history selection never triggers a network request, even after expiry. */
  cached(input: string): Snapshot | undefined {
    this.cancel()
    const entry = this.#find(normalizeLogin(input).toLowerCase())
    if (!entry) return
    this.#remember(entry)
    return describe(entry, this.#source(entry))
  }

  clear() {
    this.cancel()
    this.#entries = []
    try {
      this.#storage?.removeItem(storeKey)
    } catch {
      // In-memory history is already empty if storage is unavailable.
    }
  }

  cancel() {
    this.#pending?.controller.abort()
    this.#pending = undefined
  }

  /** One active search per app. Ignore late responses even if a transport ignores abort. */
  async open(input: string, refresh = false): Promise<Snapshot> {
    const login = normalizeLogin(input)
    const key = login.toLowerCase()
    if (this.#pending?.key === key) return this.#pending.task
    this.cancel()
    const saved = this.#find(key)
    if (!refresh && saved && this.#source(saved) === 'cache') {
      this.#remember(saved)
      return describe(saved, 'cache')
    }
    const controller = new AbortController()
    const task = this.#load(login, controller.signal, saved)
    this.#pending = { key, controller, task }
    try {
      return await task
    } finally {
      if (this.#pending?.controller === controller) this.#pending = undefined
    }
  }

  async #load(login: string, signal: AbortSignal, saved?: Entry): Promise<Snapshot> {
    try {
      const paused = this.#quota && quotaNotice(this.#quota, this.#now())
      if (paused) throw new Error(paused)
      const result = await fetchPublicProfile(login, {
        get: this.#get,
        signal,
        now: this.#now,
        onQuota: (quota) => {
          this.#quota = quota
        },
      })
      signal.throwIfAborted()
      if (result.interruption && saved && saved.fixture.repos.length >= result.fixture.repos.length) {
        throw new Error(result.interruption)
      }
      const entry: Entry = {
        fixture: result.fixture,
        fetchedAt: this.#now(),
        truncated: result.truncated,
        interrupted: !!result.interruption,
      }
      this.#remember(entry)
      const notice = this.#quota && quotaNotice(this.#quota, this.#now())
      return describe(entry, 'live', result.interruption ?? notice)
    } catch (error) {
      signal.throwIfAborted()
      if (!saved || !(error instanceof Error)) throw error
      this.#remember(saved)
      return describe(saved, this.#source(saved), error.message)
    }
  }
}
