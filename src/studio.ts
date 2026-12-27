import { selection } from './menu.ts'
import { presets, renderArtwork, type Preset } from './artwork.ts'
import type { Options } from './scene.ts'
import { releaseSky } from './sky.ts'
import { el, button, input, progress, copyText, textures } from './ui.ts'
import { styles } from './layout.ts'

const dialog = el<HTMLDialogElement>('#studio')
const canvas = el<HTMLCanvasElement>('#art')
const format = button('format')
const quantity = input('quantity')
const download = button('download')
const guides = el('#guides')
const message = el('#studio-status')
const styleButtons = el('.art-tabs')
let source: Options
let preset: Preset
let revision = 0
let timer = 0

function filename() {
  return (
    'gituniverse-' + source.system.user.login.toLowerCase() + '-' + source.style + '-' + preset.id + '.png'
  )
}

function showGuides() {
  guides.replaceChildren()
  el('#safe').hidden = !preset.guides.length
  if (!input('overlay').checked) return
  for (const g of preset.guides) {
    const mask = document.createElement('span')
    mask.style.cssText =
      'left:' + 100 * g.x + '%;top:' + 100 * g.y + '%;width:' + 100 * g.w + '%;height:' + 100 * g.h + '%'
    mask.textContent = g.label
    guides.append(mask)
  }
}

function schedule() {
  const ticket = ++revision
  window.clearTimeout(timer)
  download.disabled = true
  message.textContent = 'Composing…'
  el('#quantity-text').textContent = progress(quantity)
  el('#dimensions').textContent = preset.width + ' × ' + preset.height + ' px · PNG'
  el('#readme').hidden = preset.id !== 'readme'
  for (const b of styleButtons.querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.dataset.style === source.style))
  timer = window.setTimeout(async () => {
    try {
      const maps = await textures(source.style)
      if (ticket !== revision || !dialog.open) return
      const options = {
        ...source,
        count: quantity.valueAsNumber,
        username: input('username').checked,
        stats: input('stats').checked,
        signature: input('signature').checked,
        orbits: input('paths').checked,
        labels: input('names').checked,
      }
      // The visible preview and the encoder use the same offscreen composition.
      renderArtwork(canvas, preset, options, maps)
      const paper = el('.paper')
      paper.style.aspectRatio = preset.width + '/' + preset.height
      paper.style.setProperty('--paper-width', (100 * preset.width) / preset.height + 'cqh')
      paper.hidden = false
      showGuides()
      download.disabled = false
      message.textContent = ''
    } catch {
      el('.paper').hidden = true
      message.textContent = 'Preview unavailable. Try a smaller format or another style.'
    }
  }, 90)
}

let formatMenu: { set(value: Preset['id']): void }
export function initStudio() {
  formatMenu = selection(
    format,
    presets.map((p) => ({ value: p.id, label: p.label + ' · ' + p.width + ' × ' + p.height })),
    (value) => {
      preset = presets.find((p) => p.id === value)!
      schedule()
    },
  )
  for (const original of document.querySelectorAll('nav button')) {
    const b = original.cloneNode(true) as HTMLButtonElement
    b.onclick = () => {
      const style = styles.find((s) => s === b.dataset.style)
      if (style) {
        source.style = style
        schedule()
      }
    }
    styleButtons.append(b)
  }
  for (const control of document.querySelectorAll<HTMLInputElement>('.settings input'))
    control.oninput = schedule
  input('overlay').onchange = showGuides
  dialog.onclose = () => {
    revision++
    window.clearTimeout(timer)
    canvas.width = canvas.height = 0
    releaseSky()
  }
  button('markdown').onclick = () =>
    void copyText('![' + source.system.user.login + ' on GitUniverse](./' + filename() + ')', () => {
      message.textContent = 'Markdown copied'
    })
  download.onclick = () => {
    const ticket = revision
    const name = filename()
    download.disabled = true
    message.textContent = 'Encoding PNG…'
    const fail = () => {
      download.disabled = false
      message.textContent = 'Could not save this image. Try a smaller size.'
    }
    try {
      canvas.toBlob((blob) => {
        if (ticket !== revision) return
        if (!blob) return fail()
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = name
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        download.disabled = false
        message.textContent = 'PNG ready'
      }, 'image/png')
    } catch {
      fail()
    }
  }
}

export function openStudio(options: Options) {
  source = { ...options }
  preset = presets.find((p) => p.id === 'social')!
  formatMenu.set(preset.id)
  el('#studio-owner').textContent = '@' + source.system.user.login
  for (const id of ['username', 'stats', 'signature', 'overlay']) input(id).checked = true
  input('names').checked = options.labels
  input('paths').checked = options.orbits
  quantity.max = String(source.system.planets.length)
  quantity.value = String(source.count)
  el('.paper').hidden = true
  dialog.showModal()
  schedule()
}
