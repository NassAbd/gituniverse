import { createElement, Pause, Play } from 'lucide'
import type { Fixture } from './github.ts'
import type { Style } from './layout.ts'
import { makeSystem, type System } from './system.ts'
import { createScene, preview, type Maps, type Options } from './scene.ts'
import { button, el, input, progress, textures } from './ui.ts'
import { selection } from './menu.ts'
import { orders, isSort } from './system.ts'
import { type Preferences } from './links.ts'

const canvas = el<HTMLCanvasElement>('#view')
const count = input('count')
const sort = button('sort')
const play = button('playback')
const catalog = el<HTMLDialogElement>('#catalog')
const aside = el('aside')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const tabs = document.querySelectorAll<HTMLButtonElement>('nav button')
const fmtDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' })

export function viewer(pref: Preferences, warn: (message: string) => void) {
  let system: System | undefined, fixture: Fixture | undefined
  let scene: ReturnType<typeof createScene> | undefined
  let maps: Maps | undefined
  let running = false,
    time = 0,
    last = 0,
    selected = -1,
    hovered = -1,
    dirty = false
  let styleTask = 0
  const options = (): Options => {
    if (!system) throw new Error('Choose a profile first')
    return { system, count: pref.count, style: pref.style, orbits: pref.orbits, labels: pref.labels }
  }

  function playback(active: boolean) {
    running = active
    pref.still = !active
    play.replaceChildren(createElement(active ? Pause : Play))
    play.title = active ? 'Pause' : 'Play'
    play.setAttribute('aria-label', play.title)
    last = 0
  }

  let obstruction: { x: number; y: number; w: number; h: number } | undefined
  function measureInspector() {
    if (aside.hidden) {
      obstruction = undefined
      return
    }
    const view = canvas.getBoundingClientRect(),
      card = aside.getBoundingClientRect()
    obstruction = { x: card.x - view.x, y: card.y - view.y, w: card.width, h: card.height }
  }

  function inspect(index: number) {
    selected = index
    aside.hidden = index < 0
    measureInspector()
    dirty = true
    if (!system || index < 0) return
    const p = system.planets[index]
    const repo = p.repo
    el('.repo-notes').scrollTop = 0
    el('aside h2').title = repo.name
    el('#number').textContent =
      'PLANET ' + String(index + 1).padStart(2, '0') + ' / ' + String(pref.count).padStart(2, '0')
    el('aside h2').textContent = repo.name
    el('#language').textContent = repo.language ?? 'Unspecified'
    el('#stars').textContent = String(repo.stargazers_count)
    el('#stars').setAttribute('aria-label', repo.stargazers_count + ' stars')
    el('#forks').textContent = String(repo.forks_count)
    el('#forks').setAttribute('aria-label', repo.forks_count + ' forks')
    el('#description').textContent = [
      repo.fork && 'Fork',
      repo.archived && 'Archived',
      repo.description || 'No description available.',
    ]
      .filter(Boolean)
      .join(' · ')
    el('#dates').textContent = [
      repo.created_at && 'Created ' + fmtDate.format(new Date(repo.created_at)),
      repo.pushed_at && 'Last push ' + fmtDate.format(new Date(repo.pushed_at)),
      repo.updated_at && 'Updated ' + fmtDate.format(new Date(repo.updated_at)),
    ]
      .filter(Boolean)
      .join('\n')
    el<HTMLAnchorElement>('aside a').href = repo.html_url
    preview(el('#detail'), p, pref.style, maps)
  }

  function rebuild() {
    if (!system || !canvas.clientWidth || !canvas.clientHeight) return
    const n = pref.count
    count.max = String(system.planets.length)
    count.value = String(n)
    el('#amount').textContent = progress(count)
    el('#credit').hidden = pref.style !== 'realism' || !n
    el('#empty').hidden = !!n
    el('#empty').textContent = system.planets.length
      ? 'Move the slider to add planets'
      : 'No public repositories'
    button('browse').disabled = !system.planets.length
    hovered = -1
    const bounds = canvas.getBoundingClientRect()
    const exclusions = ['#profile', '#search', '.controls', '#browse', '#fullscreen'].map((id) => {
      const r = el(id).getBoundingClientRect()
      return { x: r.x - bounds.x - 3, y: r.y - bounds.y - 3, w: r.width + 6, h: r.height + 6 }
    })
    scene = createScene(canvas, { ...options(), exclusions }, maps)
    scene.draw(time, selected < n ? selected : -1)
    inspect(selected < n ? selected : -1)
    dirty = true
    last = 0
  }

  const showStyle = () => {
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === pref.style)))
    el('main').dataset.theme = pref.style
  }
  async function change(style: Style) {
    const version = ++styleTask
    try {
      const loaded = await textures(style)
      if (version !== styleTask) return
      maps = loaded
      pref.style = style
      showStyle()
      rebuild()
    } catch {
      if (version === styleTask) warn('Could not load this style. Check the connection and try again.')
    }
  }

  const sortMenu = selection(
    sort,
    Object.entries(orders).map(([value, label]) => ({
      value,
      label,
      hint: value === 'updated' ? 'Latest push' : undefined,
    })),
    (value) => {
      if (!fixture || !isSort(value)) return
      const id = system?.planets[selected]?.repo.id
      pref.sort = value
      try {
        localStorage.setItem('gituniverse:sort', value)
      } catch {
        /* Optional preference. */
      }
      system = makeSystem(fixture, pref.sort)
      selected = system.planets.findIndex((p) => p.repo.id === id)
      rebuild()
    },
  )

  function move(step: number) {
    if (!scene || !pref.count) return
    const from = selected >= 0 ? selected : step > 0 ? -1 : 0
    inspect((from + step + pref.count) % pref.count)
  }
  function list() {
    if (!system) return
    const filter = input('filter').value.toLowerCase().trim()
    const rows = document.createDocumentFragment()
    system.planets.forEach(({ repo }, i) => {
      if (!repo.name.toLowerCase().includes(filter)) return
      const row = document.createElement('button')
      const detail = document.createElement('small')
      detail.textContent = repo.language ?? 'Unspecified'
      row.append(repo.name, detail)
      row.onclick = () => {
        catalog.close()
        if (i >= pref.count) {
          pref.count = i + 1
          rebuild()
        }
        inspect(i)
        button('close').focus()
      }
      rows.append(row)
    })
    el('#catalog-note').textContent = rows.childElementCount
      ? rows.childElementCount +
        ' results · ' +
        orders[pref.sort] +
        '. Choosing a hidden repo expands the view.'
      : 'No matching repositories.'
    el('#results').replaceChildren(rows)
  }

  for (const tab of tabs) tab.onclick = () => void change(tab.dataset.style as Style)
  play.onclick = () => playback(!running)
  reduced.onchange = () => {
    if (reduced.matches) playback(false)
  }
  count.oninput = () => {
    pref.count = count.valueAsNumber
    rebuild()
  }
  for (const key of ['orbits', 'labels'] as const) {
    button(key).setAttribute('aria-pressed', String(pref[key]))
    button(key).onclick = () => {
      pref[key] = !pref[key]
      button(key).setAttribute('aria-pressed', String(pref[key]))
      rebuild()
    }
  }
  button('prev').onclick = () => move(-1)
  button('next').onclick = () => move(1)
  button('close').onclick = () => {
    inspect(-1)
    canvas.focus()
  }
  button('browse').onclick = () => {
    input('filter').value = ''
    list()
    catalog.showModal()
  }
  input('filter').oninput = list
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || !el('#history').hidden) return
    if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
    if (
      document.querySelector(':popover-open') ||
      (e.target instanceof Element && e.target.closest('[aria-haspopup]'))
    )
      return
    if (selected < 0 && e.target !== canvas && e.target !== document.body) return
    if (e.key === 'Escape' && selected >= 0) button('close').click()
    if (e.key === 'ArrowLeft') move(-1)
    if (e.key === 'ArrowRight') move(1)
    if (e.code === 'Space' && (e.target === canvas || e.target === document.body)) {
      e.preventDefault()
      playback(!running)
    }
  })
  const hit = (e: MouseEvent) => scene?.hit({ x: e.offsetX, y: e.offsetY }) ?? -1
  canvas.onclick = (e) => {
    inspect(hit(e))
    canvas.focus({ preventScroll: true })
  }
  canvas.onpointermove = (e) => {
    if (e.pointerType === 'touch') return
    hovered = hit(e)
    canvas.style.cursor = hovered < 0 ? 'default' : 'pointer'
    dirty = true
  }
  canvas.onpointerleave = () => {
    hovered = -1
    dirty = true
  }

  function loop(now: number) {
    const moving = running && !document.querySelector('dialog[open]')
    if (scene && (dirty || moving)) {
      if (moving && last) time += Math.min(0.08, (now - last) / 1000)
      dirty = scene.draw(time, selected >= 0 ? selected : hovered, obstruction, reduced.matches)
    }
    last = moving ? now : 0
    requestAnimationFrame(loop)
  }
  new ResizeObserver(rebuild).observe(canvas)
  playback(!pref.still && !reduced.matches)
  showStyle()
  requestAnimationFrame(loop)
  return {
    options,
    async present(data: Fixture, isCurrent: () => boolean) {
      await document.fonts.ready
      const style = pref.style
      if (style === 'realism') {
        try {
          const loaded = await textures(style)
          if (pref.style === style) maps = loaded
        } catch {
          if (pref.style === style && isCurrent()) {
            pref.style = 'pixel'
            showStyle()
            warn('The surface maps were unavailable. Showing this profile in pixel art.')
          }
        }
      }
      if (!isCurrent()) return
      if (catalog.open) catalog.close()
      const same = fixture?.user.id === data.user.id
      const id = same ? system?.planets[selected]?.repo.id : undefined
      if (fixture && !same) pref.count = 8
      if (!same) time = 0
      fixture = data
      system = makeSystem(data, pref.sort)
      selected = system.planets.findIndex((p) => p.repo.id === id)
      pref.count = Math.min(pref.count, system.planets.length)
      sort.disabled = false
      sortMenu.set(pref.sort)
      rebuild()
      return system
    },
  }
}
