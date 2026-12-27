import { popup } from './menu.ts'
import {
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Compass,
  Copy,
  createElement,
  createIcons,
  Download,
  GitFork,
  Info,
  Link,
  List,
  Maximize,
  Minimize,
  Orbit,
  Paintbrush,
  Palette,
  Pause,
  RefreshCw,
  Search,
  Star,
  Tags,
  X,
} from 'lucide'
import { normalizeLogin, parseFixture, type Fixture } from './github.ts'
import { Profiles, type Snapshot } from './profiles.ts'
import { demos, parseLink, shareUrl, type Demo, type Target } from './links.ts'
import { random } from './paint.ts'
import { button, copyText, el, input } from './ui.ts'
import { viewer } from './viewer.ts'
import { initStudio, openStudio } from './studio.ts'

createIcons({
  icons: {
    ArrowDownWideNarrow,
    ArrowRight,
    ArrowUpRight,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CircleDot,
    Compass,
    Copy,
    Download,
    GitFork,
    Info,
    Link,
    List,
    Maximize,
    Orbit,
    Paintbrush,
    Palette,
    Pause,
    RefreshCw,
    Search,
    Star,
    Tags,
    X,
  },
})

const profiles = new Profiles()
const fixtures = new Map<Demo, Fixture>()
const query = input('query')
const placeholder = query.placeholder
new ResizeObserver(() => {
  query.placeholder =
    query.clientWidth < 75
      ? 'Search'
      : query.clientWidth < 120
        ? 'Username'
        : query.clientWidth < 178
          ? 'GitHub username'
          : placeholder
}).observe(query)
const menu = el('#history')
const status = el('#status')
const notice = el('.notice')
let current: Target | undefined
let task = 0,
  timer = 0,
  pending = false

function notify(text: string, transient = false) {
  window.clearTimeout(timer)
  status.textContent = text
  notice.hidden = !text
  if (transient) timer = window.setTimeout(() => notify(''), 3600)
}
function loading(active: boolean) {
  pending = active
  if (active) el('#search').setAttribute('aria-busy', 'true')
  else el('#search').removeAttribute('aria-busy')
  el('main').dataset.ready = String(!active && !!current)
  button('export').disabled = button('share').disabled = active || !current
  button('dismiss').setAttribute('aria-label', active ? 'Cancel search' : 'Dismiss message')
}
function cancel() {
  profiles.cancel()
  task++
  loading(false)
  notify('')
}
button('dismiss').onclick = cancel

let start: ReturnType<typeof parseLink> | undefined
try {
  let saved: string | null = null
  try {
    saved = localStorage.getItem('gituniverse:sort')
  } catch {
    /* Storage is optional. */
  }
  start = parseLink(new URLSearchParams(location.search), saved)
} catch {
  notify('Invalid profile link. Enter a GitHub username or choose a demo.')
}
const { style, orbits, labels, sort, count, still } = start ?? parseLink(new URLSearchParams())
const view = { style, orbits, labels, sort, count, still }
const universe = viewer(view, notify)
const displayTime = (time: number) =>
  new Date(time).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
function avatar(canvas: HTMLCanvasElement, seed: number) {
  const rand = random(seed)
  canvas.width = canvas.height = 70
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#e2def3'
  ctx.fillRect(0, 0, 70, 70)
  ctx.fillStyle = ['#505396', '#6956ad', '#37687d', '#a75b46'][seed % 4]
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++) {
      if (rand() < 0.47) continue
      ctx.fillRect(x * 11 + 8, 8 + y * 11, 11, 11)
      ctx.fillRect(52 - x * 11, 8 + y * 11, 11, 11)
    }
}

function fillHistory() {
  for (const row of menu.querySelectorAll<HTMLButtonElement>('[data-demo]')) {
    row.setAttribute('role', 'menuitemradio')
    row.setAttribute('aria-checked', String(row.dataset.demo === current?.demo))
  }
  const saved = profiles.history()
  const recent = el('#recent')
  recent.replaceChildren()
  button('clear').hidden = !saved.length
  if (!saved.length) recent.textContent = 'Search GitHub to save a profile on this browser.'
  for (const entry of saved) {
    const { login } = entry.fixture.user
    const row = document.createElement('button')
    const stamp = document.createElement('small')
    stamp.textContent = (entry.source === 'stale' ? 'Stale' : 'Saved') + ' · ' + displayTime(entry.fetchedAt)
    row.setAttribute('role', 'menuitemradio')
    row.setAttribute('aria-checked', String(!current?.demo && current?.login === login))
    row.append(login, stamp)
    row.onclick = () => void load({ login }, 'cached')
    recent.append(row)
  }
  button('refresh').hidden = !current
  button('refresh').title = 'Get current public data for ' + (current?.login ?? '')
}

async function getDemo(key: Demo) {
  profiles.cancel()
  if (!fixtures.has(key)) {
    const response = await fetch('./fixtures/' + key + '.json')
    if (!response.ok) throw new Error('Demo unavailable')
    fixtures.set(key, parseFixture(await response.json()))
  }
  return fixtures.get(key)!
}

async function load(target: Target, mode: 'normal' | 'refresh' | 'cached' = 'normal') {
  const request = ++task
  const submitted = query.value
  const isCurrent = () => request === task
  profileMenu.close(true)
  const { login, demo } = target
  loading(true)
  notify('Loading ' + login + '…')
  let result: Snapshot | undefined
  let reading = true
  try {
    if (!demo) {
      result = mode === 'cached' ? profiles.cached(login) : await profiles.open(login, mode === 'refresh')
      if (!result) throw new Error('Saved profile unavailable. Search again to refresh it.')
    }
    const data = demo ? await getDemo(demo) : result!.fixture
    if (!isCurrent()) return
    reading = false
    notify('')
    const system = await universe.present(data, isCurrent)
    if (!system || !isCurrent()) return
    current = { login: data.user.login, demo }
    document.title = data.user.login + ' · GitUniverse'
    if (query.value === submitted) query.value = ''
    const badge = demo
      ? 'Demo'
      : result?.source === 'live'
        ? 'Live'
        : result?.source === 'stale'
          ? 'Stale'
          : 'Saved'
    el('#source').textContent = badge
    el('#source').dataset.state = badge
    el('#login').textContent = current.login
    const n = data.repos.length
    el('#total').textContent =
      n +
      (n === data.user.public_repos ? '' : ' of ' + data.user.public_repos) +
      (n === 1 && data.user.public_repos === 1 ? ' repository' : ' repositories')
    button('profile').title = result
      ? 'Retrieved ' + displayTime(result.fetchedAt) + ' · Profile history'
      : 'Demo snapshot · Profile history'
    avatar(el('#avatar'), system.seed)
    if (result?.warning) notify(result.warning)
  } catch (error) {
    if (!isCurrent() || (error instanceof Error && error.name === 'AbortError')) return
    const message =
      reading && !demo && error instanceof Error
        ? error.message
        : demo
          ? 'This demo could not be loaded. Choose another profile.'
          : 'Unable to draw this universe. Try a smaller window.'
    notify(message)
  } finally {
    if (isCurrent()) loading(false)
  }
}

for (const key of Object.keys(demos) as Demo[]) {
  const row = document.createElement('button')
  const count = document.createElement('small')
  count.textContent = { nassabd: '26 repos', few: '8 repos', zero: '0 repos', many: '107 repos' }[key]
  row.append(demos[key], count)
  row.dataset.demo = key
  row.onclick = () => void load({ login: demos[key], demo: key })
  el('#samples').append(row)
}

el('#search').onsubmit = (e) => {
  e.preventDefault()
  if (matchMedia('(max-width:580px)').matches && document.activeElement instanceof HTMLElement)
    document.activeElement.blur()
  try {
    void load({ login: normalizeLogin(query.value) })
  } catch {
    cancel()
    notify('Enter a GitHub username or profile URL, such as github.com/octocat.')
  }
}
for (const id of ['clear', 'refresh']) button(id).setAttribute('role', 'menuitem')
const profileMenu = popup(button('profile'), menu, fillHistory)
button('clear').onclick = () => {
  cancel()
  profiles.clear()
  fillHistory()
  menu.querySelector<HTMLButtonElement>('[data-demo]')?.focus()
  notify('Local history and saved data cleared.', true)
}
button('refresh').onclick = () => {
  if (current) void load({ login: current.login }, 'refresh')
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pending && !document.querySelector('dialog[open],:popover-open')) cancel()
})

button('share').onclick = () => {
  const version = task
  if (current)
    void copyText(shareUrl(location.href, { ...view, ...current }), () => {
      if (version === task) notify('Link copied', true)
    })
}
button('info').onclick = () => el<HTMLDialogElement>('#about').showModal()
const publicProject = import.meta.env.VITE_PUBLIC_SOURCE_URL
if (typeof publicProject === 'string' && /^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(publicProject)) {
  const a = el<HTMLAnchorElement>('#source-code')
  a.href = publicProject
  a.hidden = false
}
for (const modal of document.querySelectorAll('dialog')) {
  modal.querySelector('[data-close]')?.addEventListener('click', () => modal.close())
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close()
  })
}
button('fullscreen').hidden = !document.fullscreenEnabled
button('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('Fullscreen is unavailable in this browser.', true)
  }
}
document.onfullscreenchange = () =>
  button('fullscreen').replaceChildren(createElement(document.fullscreenElement ? Minimize : Maximize))

initStudio()
button('export').onclick = () => openStudio(universe.options())
if (start) void load(start)
