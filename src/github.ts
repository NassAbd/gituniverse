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
}

export type Fixture = { user: User; repos: Repo[] }

const api = 'https://api.github.com'
const handle = /^[a-z\d][\w-]*(?:\[bot\])?$/i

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
  if (input === null || typeof input === 'string') return input
  throw new Error('Expected text or null')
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
      row.private === true ||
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
    }
  })
  return { user, repos }
}

function githubFailure({ status, headers }: Response): Error {
  if (status === 404) return new Error('Public profile not found or inaccessible')
  if (status === 429 || status === 403) {
    const delay = headers.get('retry-after')
    if (delay) return new Error(`GitHub requests paused for ${delay} seconds`)
    const reset = Number(headers.get('x-ratelimit-reset'))
    if (headers.get('x-ratelimit-remaining') === '0' && reset > 0) {
      return new Error(`GitHub quota exhausted until ${new Date(reset * 1000).toISOString()}`)
    }
    return new Error(`GitHub refused the request (${status}). Wait at least a minute before retrying.`)
  }
  return new Error(`GitHub request failed (${status})`)
}

type Get = (url: string, options: RequestInit) => Promise<Response>

/** Anonymous REST probe. The visual lab reads local fixtures instead. */
export async function fetchFixture(login: string, get: Get = fetch): Promise<Fixture> {
  if (!handle.test(login)) throw new Error('Invalid GitHub login')
  const profile = `${api}/users/${login}`
  const read = async (url: string) => {
    const response = await get(url, {
      credentials: 'omit',
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!response.ok) throw githubFailure(response)
    return response
  }
  const user: unknown = await (await read(profile)).json()
  const repos: unknown[] = []
  const visited = new Set<string>()
  let url = `${profile}/repos?type=owner&per_page=100`
  while (url) {
    if (new URL(url).origin !== api || visited.has(url)) {
      throw new Error('Invalid GitHub pagination link')
    }
    visited.add(url)
    const response = await read(url)
    const page: unknown = await response.json()
    if (!Array.isArray(page)) throw new Error('Invalid repository page')
    repos.push(...page)
    url = response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/i)?.[1] ?? ''
  }
  return parseFixture({ user, repos })
}
