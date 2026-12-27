import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  createElement,
  createIcons,
  Download,
  GitFork,
  Maximize,
  Minimize,
  MousePointer2,
  Orbit,
  Paintbrush,
  Pause,
  Play,
  RotateCcw,
  Star,
  Tags,
  X,
} from 'lucide'
import { parseFixture } from './github.ts'
import { styles, type Style } from './layout.ts'
import { random } from './paint.ts'
import { readMaps } from './planets.ts'
import { createScene, preview, type Maps } from './scene.ts'
import { makeSystem, type System } from './system.ts'

createIcons({
  icons: {
    ArrowUpRight,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Compass,
    Download,
    GitFork,
    Maximize,
    MousePointer2,
    Orbit,
    Paintbrush,
    Pause,
    RotateCcw,
    Star,
    Tags,
    X,
  },
})

const el = <T extends HTMLElement = HTMLElement>(key: string) => document.querySelector<T>(key)!
const canvas = el<HTMLCanvasElement>('#view')
const profile = el<HTMLSelectElement>('#fixture')
const count = el<HTMLInputElement>('#count')
const save = el<HTMLButtonElement>('#export')
const play = el('#playback')
const status = el('#status')
const tabs = document.querySelectorAll<HTMLButtonElement>('[data-style]')
const query = new URLSearchParams(location.search)
let style: Style = styles.find((s) => s === query.get('style')) ?? 'realism'
let system: System
let maps: Maps | undefined
let scene: ReturnType<typeof createScene> | undefined
let running = !(query.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches)
let time = 0,
  selected = -1,
  hovered = -1
let generation = 0,
  loading = false,
  dirty = false
let frames = 0,
  start = 0,
  last = 0
const pressed = (key: string) => el(key).getAttribute('aria-pressed') === 'true'
const visible = () => count.valueAsNumber

function playback(active: boolean) {
  running = active
  play.replaceChildren(createElement(active ? Pause : Play))
  play.title = active ? 'Pause' : 'Play'
  play.setAttribute('aria-label', play.title)
  el('#monitor').classList.toggle('paused', !active)
  el('#fps').textContent = active ? '— FPS' : 'Paused'
  last = frames = 0
}

function avatar(seed: number) {
  const rand = random(seed)
  const ctx = el<HTMLCanvasElement>('#avatar').getContext('2d')!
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

function inspect(index: number) {
  selected = index
  const aside = el('aside')
  aside.hidden = index < 0
  dirty = true
  if (index < 0) return
  const p = system.planets[index]
  const repo = p.repo
  aside.classList.toggle('left', scene?.onRight(index) ?? false)
  aside.scrollTop = 0
  el('#number').textContent =
    'PLANET ' + String(index + 1).padStart(2, '0') + ' / ' + String(visible()).padStart(2, '0')
  el('h2').textContent = repo.name
  el('#language').textContent = repo.language ?? 'Unspecified'
  el('#stars').textContent = String(repo.stargazers_count)
  el('#forks').textContent = String(repo.forks_count)
  el('#description').textContent = [repo.fork && 'Fork', repo.archived && 'Archived', repo.description]
    .filter(Boolean)
    .join(' · ')
  el<HTMLAnchorElement>('aside a').href = repo.html_url
  preview(el('#detail'), p, style, maps)
}

function rebuild() {
  if (loading || !system) return
  const n = visible()
  count.style.setProperty('--progress', (n / Math.max(1, system.planets.length)) * 100 + '%')
  el('#amount').textContent = String(n)
  el('#credit').hidden = style !== 'realism' || !n
  el('#hint').hidden = !n
  hovered = -1
  scene = createScene(
    canvas,
    { system, count: n, style, orbits: pressed('#orbits'), labels: pressed('#labels') },
    maps,
  )
  inspect(selected < n ? selected : -1)
  scene.draw(time, selected)
  dirty = false
  status.textContent = n
    ? ''
    : system.planets.length
      ? 'Move the slider to add planets'
      : 'No public repositories'
  el('main').dataset.ready = 'true'
  save.disabled = false
  last = frames = 0
}

const fixtures = new Map<string, System>()
let textures: Promise<Maps> | undefined
async function load() {
  const task = ++generation
  loading = true
  const id = profile.value
  const mode = style
  el('main').dataset.ready = 'false'
  el('main').dataset.theme = mode
  tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === mode)))
  save.disabled = count.disabled = true
  el('aside').hidden = el('#hint').hidden = el('#credit').hidden = true
  scene = undefined
  status.textContent = 'Building system…'
  try {
    if (!fixtures.has(id)) {
      const result = await fetch('./fixtures/' + id + '.json')
      if (!result.ok) throw new Error('Missing fixture')
      fixtures.set(id, makeSystem(parseFixture(await result.json())))
    }
    if (mode === 'realism') maps = await (textures ??= readMaps())
    await document.fonts.ready
    if (task !== generation) return
    const next = fixtures.get(id)!
    if (system !== next) {
      system = next
      time = 0
      selected = -1
      count.max = String(system.planets.length)
      count.value = String(Math.min(8, system.planets.length))
    }
    el('#login').textContent = system.user.login
    el('#total').textContent = system.planets.length + ' repositories'
    avatar(system.seed)
    loading = false
    count.disabled = !system.planets.length
    rebuild()
  } catch (error) {
    if (task !== generation) return
    console.error(error)
    scene = undefined
    loading = true
    textures = undefined
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    el('aside').hidden = el('#hint').hidden = el('#credit').hidden = true
    count.disabled = true
    el('#login').textContent = profile.selectedOptions[0].text
    el('#total').textContent = 'Unavailable'
    el('#amount').textContent = '—'
    status.textContent = 'Could not load this view. Select a profile or style to retry.'
  }
}

function move(step: number) {
  if (!scene || !visible()) return
  const from = selected >= 0 ? selected : step > 0 ? -1 : 0
  inspect((from + step + visible()) % visible())
}

for (const tab of tabs)
  tab.onclick = () => {
    const mode = styles.find((s) => s === tab.dataset.style)
    if (mode) {
      style = mode
      void load()
    }
  }
profile.onchange = () => void load()
play.onclick = () => playback(!running)
el('#reset').onclick = () => {
  time = 0
  playback(false)
  inspect(-1)
  rebuild()
}
count.oninput = rebuild
for (const key of ['#orbits', '#labels'])
  el(key).onclick = () => {
    el(key).setAttribute('aria-pressed', String(!pressed(key)))
    rebuild()
  }
el('#prev').onclick = () => move(-1)
el('#next').onclick = () => move(1)
el('#close').onclick = () => inspect(-1)
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') inspect(-1)
  if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return
  if (event.key === 'ArrowLeft') move(-1)
  if (event.key === 'ArrowRight') move(1)
  if (event.code === 'Space' && (event.target === canvas || event.target === document.body)) {
    event.preventDefault()
    playback(!running)
  }
})
function hit(event: MouseEvent) {
  return scene?.hit({ x: event.offsetX, y: event.offsetY }) ?? -1
}
canvas.onclick = (e) => inspect(hit(e))
canvas.onpointermove = (event) => {
  if (event.pointerType === 'touch') return
  hovered = hit(event)
  canvas.style.cursor = hovered < 0 ? 'default' : 'pointer'
  dirty = true
}
canvas.onpointerleave = () => {
  hovered = -1
  dirty = true
}

save.onclick = async () => {
  if (!scene) return
  const active = scene
  const filename = [system.user.login, style, visible()].join('-') + '.png'
  save.disabled = true
  try {
    const blob = await active.capture()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  } catch {
    status.textContent = 'PNG export failed. Try a smaller window.'
  } finally {
    save.disabled = !scene
  }
}

el('#fullscreen').hidden = !document.fullscreenEnabled
el('#fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    status.textContent = 'Fullscreen is unavailable in this browser.'
  }
}
document.onfullscreenchange = () => {
  el('#fullscreen').replaceChildren(createElement(document.fullscreenElement ? Minimize : Maximize))
}

function loop(now: number) {
  if (scene && (dirty || running)) {
    if (running) {
      if (!frames) start = now
      if (last) time += Math.min(0.08, (now - last) / 1000)
      last = now
      frames++
      if (now - start >= 1000) {
        el('#fps').textContent = Math.round(((frames - 1) * 1000) / (now - start)) + ' FPS'
        frames = 0
      }
    }
    scene.draw(time, selected >= 0 ? selected : hovered)
    dirty = false
  }
  requestAnimationFrame(loop)
}
new ResizeObserver(rebuild).observe(canvas)
playback(running)
void load()
requestAnimationFrame(loop)
