import { layout, position, type Body, type Point, type Style } from './layout.ts'
import { disk, glow, surface, tau, type Context } from './paint.ts'
import { planetSprite, readMaps } from './planets.ts'
import { background } from './sky.ts'
import type { Planet, System } from './system.ts'

export type Options = {
  system: System
  style: Style
  count: number
  orbits: boolean
  labels: boolean
}
export type Maps = Awaited<ReturnType<typeof readMaps>>

type Sprite = ReturnType<typeof planetSprite>
type Box = { x: number; y: number; w: number; h: number }
const intersects = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h

function stamp(ctx: Context, sprite: Sprite, body: Body, pixel: boolean) {
  const size = body.radius * sprite.factor
  ctx.imageSmoothingEnabled = !pixel
  ctx.drawImage(
    sprite.canvas,
    Math.round(body.x - size),
    Math.round(body.y - size),
    Math.round(2 * size),
    Math.round(2 * size),
  )
}

export function preview(canvas: HTMLCanvasElement, p: Planet, style: Style, maps?: Maps) {
  const ctx = canvas.getContext('2d')!
  const radius = p.rings ? 61 : 95
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  stamp(
    ctx,
    planetSprite(p, style, -2.62, radius, maps),
    { x: canvas.width / 2, y: canvas.height / 2, radius },
    style === 'pixel',
  )
}

export function createScene(canvas: HTMLCanvasElement, options: Options, maps?: Maps) {
  const { system, style, count, orbits } = options
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const dpr = Math.min(2, window.devicePixelRatio, Math.sqrt(4_000_000 / (w * h)))
  const ctx = canvas.getContext('2d', { alpha: false })!
  canvas.width = Math.floor(w * dpr)
  canvas.height = Math.floor(h * dpr)
  ctx.scale(dpr, dpr)
  const pixel = style === 'pixel',
    atlas = style === 'atlas',
    small = w < 640
  const planets = system.planets.slice(0, count)
  const frame = layout(w, h, planets)
  const sky = background(w, h, dpr, style, system.seed, frame, orbits)
  const sprites: { angle: number; image: Sprite }[] = []
  let bodies: Body[] = []
  const labels = new Map<number, Box>()

  function drawBody(p: Planet, i: number, time: number, selected: boolean) {
    const body = bodies[i]
    const { x, y, radius } = body
    const light = Math.atan2(frame.y - y, frame.x - x)
    if (!sprites[i] || Math.abs(sprites[i].angle - light) > 0.095) {
      sprites[i] = { angle: light, image: planetSprite(p, style, light, radius, maps) }
    }
    if (selected) {
      ctx.strokeStyle = atlas ? '#854821' : '#f8d7b4'
      ctx.lineWidth = 1.6
      for (let j = 0; j < 4; j++) {
        ctx.beginPath()
        ctx.arc(x, y, radius + 8, (j * tau) / 4 + 0.38, (j * tau) / 4 + 1.19)
        ctx.stroke()
      }
    }
    if (style === 'realism') {
      const cold = ['terra', 'frost', 'ocean'].includes(p.biome)
      const tint = cold ? '#5ba5ff' : '#ffae6a'
      glow(ctx, x, y, radius * 1.52, [
        [0, '#000000'],
        [0.64, tint + '27'],
        [0.75, tint + '10'],
        [1, tint + '00'],
      ])
    }
    const moon = (front: boolean) => {
      for (let m = 0; m < p.moons; m++) {
        const a = time * 0.26 + Math.PI * m + 0.36
        if (Math.sin(a) > 0 !== front) continue
        const dx = radius * 1.68 * Math.cos(a)
        const dy = radius * 0.57 * Math.sin(a) - dx * 0.52
        const r = Math.max(1.7, radius * 0.126)
        if (pixel) {
          const unit = Math.max(1, Math.round(r * 0.42))
          const a = Math.round(x + dx - 2 * unit),
            b = Math.round(y + dy - 2 * unit)
          ctx.fillStyle = '#a598c4'
          ctx.fillRect(a + unit, b, 3 * unit, 5 * unit)
          ctx.fillRect(a, b + unit, 5 * unit, 3 * unit)
          ctx.fillStyle = '#fff6dc'
          ctx.fillRect(a + unit, b, 2 * unit, 3 * unit)
          ctx.fillRect(a, b + unit, 4 * unit, unit)
        } else {
          disk(ctx, x + dx, y + dy, r, '#817c82')
          disk(
            ctx,
            x + dx + r * Math.cos(light) * 0.27,
            y + dy + r * Math.sin(light) * 0.27,
            r * 0.74,
            '#e3d6c1',
          )
        }
      }
    }
    moon(false)
    stamp(ctx, sprites[i].image, body, pixel)
    moon(true)
  }

  function drawLabels(focus: number) {
    labels.clear()
    const size = small ? 10.5 : w < 1100 ? 12 : 13
    const used: Box[] = bodies.map((b) => ({ x: b.x, y: b.y, w: 2 * b.radius + 5, h: 2 * b.radius + 5 }))
    const starLabel = {
      x: frame.x,
      y: frame.y + frame.sun * (atlas ? 1.24 : 1) + (small ? 16 : 24),
      w: small ? 65 : 104,
      h: 20,
    }
    used.push({ x: frame.x, y: frame.y, w: frame.sun * 2, h: frame.sun * 2 })
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = atlas ? '#f2e7c7' : '#000'
    ctx.shadowBlur = 7
    if (options.labels) {
      ctx.font = atlas ? 'italic bold 17px Georgia' : '650 ' + (size + 3) + 'px Space, sans-serif'
      ctx.fillStyle = atlas ? '#613412' : '#ffe3bd'
      if (!used.some((b) => intersects(starLabel, b))) {
        ctx.fillText(system.user.login, starLabel.x, starLabel.y)
        used.push(starLabel)
      }
    }
    // Dense views retain all planets and reserve the labels for top-ranked repos.
    const indexes = Array.from(bodies.keys())
      .slice(0, small ? 9 : 18)
      .filter((i) => i !== focus)
    if (focus >= 0) indexes.unshift(focus)
    for (const i of indexes) {
      const active = i === focus
      if (!options.labels && !active) continue
      const { x, y, radius } = bodies[i]
      const { repo, rings } = planets[i]
      ctx.font = atlas
        ? 'italic ' + (size + 2) + 'px Georgia'
        : (active ? '650 ' : '500 ') + size + 'px Inter, sans-serif'
      let text = repo.name
      const limit = small ? 15 : 30
      if (text.length > limit) text = text.slice(0, limit - 1) + '…'
      const width = ctx.measureText(text).width + 12
      const box = { w: width, h: size + 9 }
      const dy = radius + (small ? 14 : 19)
      const dx = (rings ? radius * 2 : radius) + width / 2 + 5
      const places = [
        [x, y + dy],
        [x, y - dy],
        [x + dx, y],
        [x - dx, y],
      ].map(([px, py]) => ({ x: Math.min(w - width / 2, Math.max(width / 2, px)), y: py, ...box }))
      const fit = places.find(
        (candidate) =>
          candidate.y > 10 && candidate.y < h - 12 && !used.some((b) => intersects(b, candidate)),
      )
      if (!fit && !active) continue
      const label = fit ?? places[0]
      used.push(label)
      labels.set(i, label)
      ctx.fillStyle = atlas ? '#291e17' : active ? '#ffe4ba' : '#e1e4ef'
      ctx.strokeStyle = atlas ? '#eddabbcc' : '#040611bb'
      ctx.lineWidth = 3
      ctx.lineJoin = 'round'
      ctx.strokeText(text, label.x, label.y)
      ctx.fillText(text, label.x, label.y)
    }
    ctx.restore()
  }

  function draw(time: number, focus: number) {
    ctx.drawImage(sky, 0, 0, w, h)
    bodies = planets.map((_, i) => position(frame, i, time))
    planets.forEach((p, i) => {
      if (i !== focus) drawBody(p, i, time, false)
    })
    if (focus >= 0) drawBody(planets[focus], focus, time, true)
    drawLabels(focus)
  }

  function hit(point: Point) {
    let best = -1,
      distance = Infinity
    bodies.forEach(({ x, y, radius }, i) => {
      const d = Math.hypot(point.x - x, point.y - y)
      if (d < Math.max(radius + 6, 19) && d < distance) {
        best = i
        distance = d
      }
    })
    if (best >= 0) return best
    for (const [i, label] of labels) if (intersects(label, { ...point, w: 1, h: 1 })) return i
    return -1
  }

  function capture() {
    const copy = surface(canvas.width, canvas.height)
    copy.drawImage(canvas, 0, 0)
    copy.scale(dpr, dpr)
    copy.font = '600 ' + (small ? 12 : 15) + 'px Space, sans-serif'
    copy.fillStyle = atlas ? '#4f3724' : '#efeff4'
    copy.fillText('GitUniverse  /  @' + system.user.login, 18, 28)
    if (style === 'realism' && count) {
      copy.font = '11px Inter, sans-serif'
      copy.fillText('Surface maps adapted from NASA / ESA / USGS', 18, h - 16)
    }
    return new Promise<Blob>((resolve, reject) => {
      copy.canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode PNG'))),
        'image/png',
      )
    })
  }
  const onRight = (index: number) => (bodies[index]?.x ?? position(frame, index, 0).x) > w - 330
  return { draw, hit, capture, onRight }
}
