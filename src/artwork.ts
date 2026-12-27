import { layout, position, type Frame } from './layout.ts'
import { createScene, type Maps, type Options } from './scene.ts'
import type { Planet } from './system.ts'

type Box = { x: number; y: number; w: number; h: number }
export type Guide = Box & { label: string }
export type Preset = {
  id: 'linkedin' | 'x' | 'social' | 'square' | 'hd' | '4k' | 'mobile' | 'readme'
  label: string
  width: number
  height: number
  guides: readonly Guide[]
}
export type ArtOptions = Omit<Options, 'artwork'> & { username: boolean; stats: boolean; signature: boolean }

const avatar: Guide = { x: 0, y: 0.42, w: 0.21, h: 0.58, label: 'Profile photo' }
export const presets: readonly Preset[] = [
  { id: 'linkedin', label: 'LinkedIn banner', width: 1584, height: 396, guides: [avatar] },
  {
    id: 'x',
    label: 'X header',
    width: 1500,
    height: 500,
    guides: [
      { x: 0, y: 0, w: 1, h: 0.12, label: 'Possible crop' },
      { x: 0, y: 0.88, w: 1, h: 0.12, label: 'Possible crop' },
      { ...avatar, h: 0.46 },
    ],
  },
  { id: 'social', label: 'Social sharing card', width: 1200, height: 630, guides: [] },
  { id: 'square', label: 'Square artwork', width: 1080, height: 1080, guides: [] },
  { id: 'hd', label: 'Desktop · Full HD', width: 1920, height: 1080, guides: [] },
  { id: '4k', label: 'Desktop · 4K', width: 3840, height: 2160, guides: [] },
  {
    id: 'mobile',
    label: 'Mobile wallpaper',
    width: 1080,
    height: 1920,
    guides: [
      { x: 0, y: 0, w: 1, h: 0.22, label: 'Clock and widgets' },
      { x: 0, y: 0.91, w: 1, h: 0.09, label: 'Lock screen controls' },
    ],
  },
  { id: 'readme', label: 'GitHub README', width: 1280, height: 640, guides: [] },
]

type Composition = {
  width: number
  height: number
  frame: Frame
  labelSize: number
  reserved: Box[]
  identity?: Box
  footer: Box
  credit?: string
  stats?: string
}

// A poster uses the live layout's same slots and tilt. Work in a logical viewport
// before scaling to output pixels so 4K doubles every radius, not just the axes.
function frameFor(area: Box, planets: Planet[], reserved: Box[]): Frame {
  const scale = Math.max(area.w, area.h) / 1360
  const frame = layout(area.w / scale, area.h / scale, planets, false)
  const portrait = area.h > area.w
  frame.x = area.x + area.w / 2
  frame.y = area.y + area.h / 2
  const sparse = Math.max(0, 8 - planets.length) / 8
  frame.sun = planets.length ? frame.sun * scale * (1.08 + 0.4 * sparse) : Math.min(area.w, area.h) * 0.19
  frame.radii = frame.radii.map((r) => r * scale * (1.1 + 0.28 * sparse))
  const placed = [{ x: frame.x, y: frame.y, radius: frame.sun * 1.35 }]
  frame.tracks.forEach((track, i) => {
    track.a *= scale * (1 + 0.91 * sparse) * (portrait ? 1.08 : 1)
    track.b *= scale * (1 + 0.84 * sparse) * (portrait ? 0.85 : 1)
    // Keep an entire ring or moon in view. Probe alternative angles on the same
    // orbit before accepting an overlap in a very dense universe.
    const planet = planets[i]
    const radius = frame.radii[i] * (planet.rings || planet.moons ? 2.2 : 1.05) + 3
    const base = track.phase
    let best = base,
      clearance = -Infinity
    for (let j = 0; j < 20; j++) {
      track.phase = base + j * Math.PI * (3 - Math.sqrt(5))
      const { x, y } = position(frame, i, 0)
      if (Math.min(x - area.x, y - area.y, area.x + area.w - x, area.y + area.h - y) < radius) continue
      if (
        reserved.some(
          (b) => x + radius > b.x && x - radius < b.x + b.w && y + radius > b.y && y - radius < b.y + b.h,
        )
      )
        continue
      let nearest = Infinity
      for (const other of placed) {
        nearest = Math.min(nearest, Math.hypot(x - other.x, y - other.y) - other.radius - radius)
      }
      if (nearest > clearance) {
        clearance = nearest
        best = track.phase
      }
      if (clearance >= 0) break
    }
    track.phase = best
    const p = position(frame, i, 0)
    placed.push({ x: p.x, y: p.y, radius })
  })
  return frame
}

export function compose(preset: Preset, options: ArtOptions): Composition {
  const { count, system, style } = options
  if (!Number.isInteger(count) || count < 0 || count > system.planets.length)
    throw new RangeError('Invalid planet count')
  const { id, width, height } = preset
  const box = (x: number, y: number, w: number, h: number): Box => ({
    x: x * width,
    y: y * height,
    w: w * width,
    h: h * height,
  })
  const reserved = preset.guides.map((b) => box(b.x, b.y, b.w, b.h))
  const caption = options.username || options.stats
  const header = id === 'linkedin' || id === 'x'
  const mobile = id === 'mobile'
  const desktop = id === 'hd' || id === '4k'
  const crop = id === 'x' ? 0.12 : 0
  const labelSize = Math.round(desktop ? width / 96 : mobile ? 22 : id === 'square' ? 18 : header ? 14 : 15)
  const footer = box(
    header ? 0.23 : 0.04,
    mobile ? 0.855 : 0.925 - crop,
    header ? 0.74 : 0.92,
    mobile ? 0.047 : 0.065,
  )
  reserved.push({ x: 0, y: footer.y, w: width, h: footer.h })
  let area = box(0.01, 0.035, 0.98, 0.89)
  let identity: Box | undefined
  if (header) {
    if (caption) identity = box(0.23, 0.29, 0.22, 0.35)
    const left = caption ? 0.45 : 0.21
    area = box(left, 0.03 + crop, 0.99 - left, 0.895 - 2 * crop)
  } else if (desktop) {
    if (caption) identity = box(0.04, 0.03, 0.265, 0.165)
  } else if (mobile || id === 'square') {
    const top = mobile ? 0.225 : 0.03
    const heading = mobile ? 0.089 : 0.142
    if (caption) identity = box(0.08, top, 0.84, heading)
    const start = top + (caption ? heading : 0)
    area = box(mobile ? 0.07 : 0.02, start, mobile ? 0.86 : 0.96, footer.y / height - start)
  } else if (caption) {
    const left = id === 'readme' ? 0.34 : 0.37
    identity = box(0.05, 0.33, left - 0.05, 0.31)
    area = box(left, 0.025, 0.99 - left, 0.9)
  }
  if (identity) reserved.push(identity)
  const planets = system.planets.slice(0, count)
  // Both body envelopes and labels should respect the outer margin.
  reserved.push(box(0, 0, 0.02, 1), box(0.98, 0, 0.02, 1))
  const frame = frameFor(area, planets, reserved)
  const stars = planets.reduce((total, planet) => total + planet.repo.stargazers_count, 0)
  const stats = options.stats
    ? count +
      (count === 1 ? ' repository' : ' repositories') +
      ' · ' +
      stars.toLocaleString('en-US') +
      (stars === 1 ? ' star' : ' stars')
    : undefined
  const credit = style === 'realism' && count ? 'Surface maps adapted from NASA / ESA / USGS' : undefined
  return { width, height, frame, reserved, labelSize, identity, footer, stats, credit }
}

// Space Grotesk and Inter are supplied by the app. Reduce the type before
// wrapping unusually long logins and keep every character of the actual name.
function drawCaptions(ctx: CanvasRenderingContext2D, preset: Preset, options: ArtOptions, art: Composition) {
  const { identity, footer, stats, credit } = art
  const atlas = options.style === 'atlas'
  const centered = preset.id === 'square' || preset.id === 'mobile'
  const accent = atlas ? '#81401c' : '#ffbd83'
  const primary = atlas ? '#342215' : '#fffaf4'
  const secondary = atlas ? '#4b311e' : '#d1d6e5'
  ctx.save()
  ctx.textBaseline = 'middle'
  ctx.shadowColor = atlas ? '#fae7bb' : '#090712'
  ctx.shadowBlur = art.labelSize * 0.52
  if (identity) {
    const { x, y, w, h } = identity
    const title = options.username ? '@' + options.system.user.login : ''
    const titleFont = (size: number) =>
      atlas ? 'italic bold ' + size + 'px Georgia, serif' : '700 ' + size + 'px Space, sans-serif'
    const titleSize = Math.floor(Math.min(h * 0.48, w * 0.185, art.labelSize * 3.9))
    ctx.font = titleFont(titleSize)
    const lines = title ? [title] : []
    if (title && ctx.measureText(title).width > 2.1 * w) {
      const split = Math.ceil(title.length / 2)
      lines.splice(0, 1, title.slice(0, split), title.slice(split))
    }
    const widest = Math.max(w, ...lines.map((line) => ctx.measureText(line).width))
    const size = Math.floor(titleSize * Math.min(w / widest, 1 / Math.max(1, lines.length)))
    let small = Math.round(art.labelSize * (title ? 1.37 : 1.65))
    ctx.font = '500 ' + small + 'px Inter, sans-serif'
    if (stats) small = Math.floor(small * Math.min(1, w / ctx.measureText(stats).width))
    const gap = title && stats ? small : 0
    const total = lines.length * size * 1.12 + (stats ? small + gap : 0)
    let top = y + (h - total) / 2
    ctx.font = titleFont(size)
    for (const line of lines) {
      let left = centered ? x + (w - ctx.measureText(line).width) / 2 : x
      if (line[0] === '@') {
        ctx.fillStyle = accent
        ctx.fillText('@', left, top + size / 2)
        left += ctx.measureText('@').width
      }
      ctx.fillStyle = primary
      ctx.fillText(line.replace(/^@/, ''), left, top + size / 2)
      top += size * 1.12
    }
    if (stats) {
      ctx.font = '500 ' + small + 'px Inter, sans-serif'
      ctx.fillStyle = secondary
      ctx.fillText(stats, centered ? x + (w - ctx.measureText(stats).width) / 2 : x, top + gap + small / 2)
    }
  }
  const baseline = footer.y + footer.h / 2
  if (credit) {
    ctx.fillStyle = secondary
    ctx.font = '500 ' + Math.round(art.labelSize * 0.82) + 'px Inter, sans-serif'
    ctx.fillText(credit, footer.x, baseline)
  }
  if (options.signature) {
    const size = art.labelSize * 1.12
    ctx.textAlign = 'right'
    ctx.font = '650 ' + size + 'px Space, sans-serif'
    ctx.fillStyle = primary
    ctx.fillText('GitUniverse', footer.x + footer.w, baseline)
    ctx.translate(footer.x + footer.w - ctx.measureText('GitUniverse').width - size, baseline)
    ctx.rotate(-0.55)
    ctx.fillStyle = ctx.strokeStyle = accent
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.lineWidth = size * 0.07
    ctx.ellipse(0, 0, size * 0.72, size * 0.15, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

export function renderArtwork(
  canvas: HTMLCanvasElement,
  preset: Preset,
  options: ArtOptions,
  maps?: Maps,
): void {
  if (options.style === 'realism' && options.count && !maps) throw new Error('Surface maps are unavailable')
  const artwork = compose(preset, options)
  const scene = createScene(canvas, { ...options, artwork }, maps)
  scene.draw(0, -1)
  const ctx = canvas.getContext('2d')
  if (!ctx || ctx.isContextLost?.()) throw new Error('Artwork exceeds available canvas memory')
  drawCaptions(ctx, preset, options, artwork)
}
