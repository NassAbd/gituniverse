import { normalizeLogin } from './github.ts'
import { styles, type Style } from './layout.ts'

export const demos = { nassabd: 'NassAbd', few: 'octocat', zero: 'ghost', many: 'defunkt' }
export type Demo = keyof typeof demos
export const orders = { stars: 'Most starred', updated: 'Recently updated', oldest: 'Oldest first' }
export type Order = keyof typeof orders
export type Preferences = {
  style: Style
  count: number
  sort: Order
  orbits: boolean
  labels: boolean
  still: boolean
}
export type Target = { login: string; demo?: Demo }

export function parseLink(params: URLSearchParams): Preferences & Target {
  const key = params.get('demo') ?? (params.has('user') ? null : 'nassabd')
  if (
    params.getAll('user').length > 1 ||
    params.getAll('demo').length > 1 ||
    (key !== null && !Object.hasOwn(demos, key))
  ) {
    throw new Error('Invalid profile link. Enter a GitHub username to continue.')
  }
  const demo = key as Demo | null
  const login = normalizeLogin(params.get('user') ?? (demo ? demos[demo] : ''))
  if (demo && demos[demo].toLowerCase() !== login.toLowerCase())
    throw new Error('This link points to two different profiles.')
  const n = params.get('count') ?? ''
  const sort = params.get('sort') ?? ''
  return {
    login,
    ...(demo ? { demo } : {}),
    style: styles.find((s) => s === params.get('style')) ?? 'realism',
    sort: Object.hasOwn(orders, sort) ? (sort as Order) : 'stars',
    count: /^\d{1,3}$/.test(n) && Number(n) <= 300 ? Number(n) : 8,
    labels: params.get('labels') !== '0',
    orbits: params.get('orbits') !== '0',
    still: params.get('still') === '' || params.get('still') === '1',
  }
}

export function shareUrl(base: string, view: Preferences & Target): string {
  const url = new URL(base)
  url.hash = ''
  const params = new URLSearchParams({
    user: view.login,
    style: view.style,
    count: String(view.count),
    sort: view.sort,
    orbits: view.orbits ? '1' : '0',
    labels: view.labels ? '1' : '0',
  })
  if (view.demo) params.set('demo', view.demo)
  if (view.still) params.set('still', '1')
  url.search = params.toString()
  return url.href
}
