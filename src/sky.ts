import { clamp, clouds, dither, glow, ink, noise, random, surface, tau, type Context } from './paint.ts'
import type { Frame, Style } from './layout.ts'

function sky(ctx: Context, w: number, h: number, style: Style, seed: number) {
  const rand = random(seed)
  const pixel = style === 'pixel',
    atlas = style === 'atlas'
  const step = pixel ? 3 : 1.65
  const buffer = surface(Math.ceil(w / step), Math.ceil(h / step))
  const { width, height } = buffer.canvas
  const img = buffer.createImageData(width, height)
  const shift = seed % 541
  const palette = [0x080a21, 0x0f1130, 0x191844, 0x28225d, 0x43317f, 0x5c398e, 0x8651a0]
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x)
      const u = x / width - 0.5,
        v = y / height - 0.5
      if (atlas) {
        const stain = 20 * clouds(u * 9, v * 7) - 74 * (u * u + v * v) + rand() * 12
        img.data[i] = 239 + stain
        img.data[i + 1] = 223 + stain
        img.data[i + 2] = 183 + stain
      } else {
        // A wide band of dust punctuated by brighter cloud edges and extinction lanes.
        const a = u * 5 + shift,
          b = v * 3
        const warp = clouds(a * 1.6, b * 1.3, 4)
        const wisp = clouds(a * 3 + warp * 1.7, b * 4 + warp, 6)
        const filament = Math.abs(v + u * 0.57 + 0.12 + 0.21 * warp + wisp * 0.07)
        const density = Math.exp(-4.9 * filament) * Math.max(0, 0.65 + warp + 0.65 * wisp)
        const mist = clouds(a * 11 + 3 * wisp, b * 13 + 2 * warp, 3)
        const n = density * (0.55 + 0.29 * mist + 0.15 * noise(x * 0.82, y * 0.82))
        if (pixel) {
          ink(img, i, palette[Math.floor(6.99 * clamp(density * 0.68 + 0.086 * dither(x, y)))])
          continue
        }
        const painterly = style === 'illustrated'
        const edge = painterly ? Math.floor(density * 6) / 6 : n
        const grain = rand() * (2.5 + 12 * n)
        const purple = 0.5 + 0.5 * Math.sin(6 * u + 2 * v)
        img.data[i] = (painterly ? 18 : 4) + edge * (26 + 35 * purple) + grain
        img.data[i + 1] = (painterly ? 17 : 7) + edge * 36 + grain
        img.data[i + 2] = (painterly ? 45 : 16) + edge * 84 + grain + 6 * warp
      }
      img.data[i + 3] = 255
    }
  buffer.putImageData(img, 0, 0)
  ctx.imageSmoothingEnabled = !pixel
  ctx.drawImage(buffer.canvas, 0, 0, w, h)
  const total = (w * h) / (pixel ? 835 : atlas ? 3100 : 216)
  for (let i = 0; i < total; i++) {
    const x = Math.floor(rand() * w),
      y = Math.floor(rand() * h)
    const t = rand() ** 8
    const color = atlas ? '#65452a' : ['#ffcc99', '#8fc6ff', '#d0ceff', '#fbf7f6', '#b1caff'][i % 5]
    ctx.globalAlpha = rand() * 0.54 + 0.14
    if (pixel) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, 2, 2)
      if (t > 0.91) {
        ctx.fillStyle = i % 2 ? '#f0d7ff' : '#aaddff'
        ctx.globalAlpha = 0.82
        ctx.fillRect(x - 4, y, 10, 2)
        ctx.fillRect(x, y - 6, 2, 14)
        ctx.fillRect(x - 2, y - 2, 6, 6)
        ctx.fillStyle = '#fff6dc'
        ctx.fillRect(x, y, 2, 2)
      } else if (t > 0.68) {
        ctx.fillRect(x - 2, y, 6, 2)
        ctx.fillRect(x, y - 2, 2, 6)
      }
    } else {
      if (t > 0.975 && !atlas) {
        glow(ctx, x, y, 10, [
          [0, color + 'c0'],
          [0.29, color + '22'],
          [1, color + '00'],
        ])
        ctx.fillStyle = color
        ctx.fillRect(x - 4, y, 8, 0.45)
        ctx.fillRect(x, y - 4, 0.45, 8)
      }
      // Tiny antialiased arcs produced slightly different edge pixels on repeat
      // captures. Paint a fixed center and a faint outer footprint instead.
      const r = 0.26 + rand() * 0.38 + t * 0.94
      const alpha = ctx.globalAlpha
      ctx.fillStyle = color
      if (r > 0.65) {
        ctx.globalAlpha = alpha * clamp((r - 0.65) * 0.55)
        ctx.fillRect(x - 1, y - 1, 3, 3)
      }
      ctx.globalAlpha = alpha * clamp(r * r * 2.3)
      ctx.fillRect(x, y, 1, 1)
    }
  }
  ctx.globalAlpha = 1
}

function star(ctx: Context, frame: Frame, seed: number, style: Style) {
  const pixel = style === 'pixel',
    atlas = style === 'atlas'
  const { sun, x, y } = frame
  const rand = random(seed)
  const r = pixel ? 39 : Math.ceil(Math.max(80, sun * 2))
  const diskWidth = Math.ceil(1.55 * r)
  const plasma = surface(2 * diskWidth)
  const img = plasma.createImageData(2 * diskWidth, 2 * diskWidth)
  const palette = [0xd73143, 0xf75728, 0xff842d, 0xffb837, 0xffda49, 0xffed83, 0xffffbf, 0xfffee4]
  const s = seed % 318
  for (let j = 0; j < 2 * diskWidth; j++)
    for (let k = 0; k < 2 * diskWidth; k++) {
      const i = 4 * (j * 2 * diskWidth + k)
      const u = (k + 0.5 - diskWidth) / r,
        v = (j + 0.5 - diskWidth) / r
      const d = Math.hypot(u, v)
      const a = Math.atan2(v, u)
      const warp = clouds(u * 4 + s, v * 4)
      const wave = clouds(u * 9 + s + warp * 2.7, v * 9 + warp * 3.1)
      if (atlas) {
        if (d < 0.92) ink(img, i, d > 0.89 ? 0x5f3d1c : wave > 0.25 ? 0xd5983e : 0xe7af54)
        else if (d < 1.38 && Math.cos(42 * a + 0.88 * Math.sin(14 * d)) > (d - 1) * 3.1) ink(img, i, 0x976726)
        continue
      }
      if (d < 1) {
        const granules = clouds(u * 43 + 4 * wave, v * 43 + 5 * warp, 3)
        const hot = 0.67 + 0.34 * warp + wave * 0.45 + 0.24 * granules - 0.24 * d ** 3 + 0.51 * d ** 26
        if (pixel || style === 'illustrated') {
          const heat = 0.61 + warp * 0.55 + wave * 0.44 - 0.25 * d ** 4 + (pixel ? dither(k, j) * 0.07 : 0)
          ink(img, i, palette[d > 0.96 ? 6 : Math.floor(7.99 * clamp(heat))])
        } else {
          img.data[i] = 255
          img.data[i + 1] = 71 + hot * 204
          img.data[i + 2] = 5 + hot ** 2 * 170
          img.data[i + 3] = 255
        }
      } else {
        const stream = clouds(31 * u + wave, 31 * v + warp, 3)
        const ray = 0.075 + 0.088 * warp + 0.055 * wave + 0.047 * stream + 0.035 * noise(a * 71, s)
        const brightness = clamp(0.82 - (d - 1) * 6.8 + wave * 0.72 + stream * 0.5)
        if (pixel || style === 'illustrated') {
          if (d < 1.05 + ray * 1.37) ink(img, i, palette[Math.floor(brightness * 4)])
        } else {
          img.data[i] = 255
          img.data[i + 1] = 82 + brightness * 117
          img.data[i + 2] = 12 + brightness * 51
          img.data[i + 3] = 255 * clamp(0.88 * Math.exp(-(d - 1) * 23) + brightness * ray * 7)
        }
      }
    }
  plasma.putImageData(img, 0, 0)
  if (!atlas) {
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx, x, y, sun * 5.7, [
      [0, '#ffb330'],
      [0.17, '#ff6807bd'],
      [0.22, '#ff630268'],
      [0.35, '#db480831'],
      [0.6, '#a3350712'],
      [1, '#72160600'],
    ])
    if (style === 'realism') {
      ctx.save()
      ctx.translate(x, y)
      for (let j = 0; j < 310; j++) {
        ctx.rotate(rand() * tau)
        ctx.fillStyle = '#ff881105'
        ctx.beginPath()
        ctx.moveTo(sun, -sun * 0.045)
        ctx.lineTo(sun * (1.12 + rand() ** 3 * 1.29), 0)
        ctx.lineTo(sun, sun * 0.045)
        ctx.fill()
      }
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  const span = (sun * diskWidth) / r
  ctx.drawImage(plasma.canvas, x - span, y - span, span * 2, span * 2)
}

// Only retain the last sky. Its costly noise fields are independent of planet count.
let backdrop: { key: string; canvas: HTMLCanvasElement } | undefined

export function releaseSky() {
  // Active scenes may still hold this shared sky when Studio changes format.
  backdrop = undefined
}

export function background(
  w: number,
  h: number,
  dpr: number,
  style: Style,
  seed: number,
  frame: Frame,
  orbits: boolean,
  movable = false,
) {
  const key = [w, h, dpr, style, seed, frame.x, frame.y, frame.sun, movable].join('/')
  if (backdrop?.key !== key) {
    releaseSky()
    const base = surface(w * dpr, h * dpr)
    base.scale(dpr, dpr)
    sky(base, w, h, style, seed)
    if (!movable) star(base, frame, seed, style)
    backdrop = { key, canvas: base.canvas }
  }
  const ctx = surface(w * dpr, h * dpr)
  if (!movable) ctx.drawImage(backdrop.canvas, 0, 0)
  ctx.scale(dpr, dpr)
  if (movable) star(ctx, frame, seed, style)
  const atlas = style === 'atlas',
    pixel = style === 'pixel'
  ctx.save()
  ctx.translate(frame.x, frame.y)
  ctx.rotate(frame.angle)
  if (atlas) {
    ctx.strokeStyle = '#5c412844'
    ctx.lineWidth = 0.7
    for (let j = 0; j < 48; j++) {
      ctx.rotate(tau / 48)
      ctx.beginPath()
      ctx.moveTo(frame.sun * 1.35, 0)
      ctx.lineTo(Math.max(w, h), 0)
      ctx.stroke()
    }
  }
  if (orbits) {
    ctx.strokeStyle = atlas ? '#56371b93' : pixel ? '#a097df66' : '#c9d6ff4f'
    const density = Math.max(1, frame.tracks.length / 14)
    ctx.globalAlpha = Math.max(0.17, density ** -0.64)
    ctx.lineWidth = pixel ? 1.4 : 0.85
    if (pixel) ctx.setLineDash([2, 4])
    for (const [i, { a, b }] of frame.tracks.entries()) {
      if (i % Math.ceil(frame.tracks.length / 56)) continue
      ctx.beginPath()
      ctx.ellipse(0, 0, a, b, 0, 0, tau)
      ctx.stroke()
    }
    if (frame.tracks.length >= 5 && frame.tracks.length <= 48) {
      const rand = random(seed)
      const belt = frame.tracks[Math.floor(0.6 * frame.tracks.length)]
      for (let i = 0; i < 1350; i++) {
        const theta = rand() * tau
        const delta = 1.063 + (rand() + rand() - 1) * 0.073
        const size = rand() ** 3 * (pixel ? 2.4 : 1.65) + 0.36
        ctx.fillStyle = atlas ? '#68442191' : i % 2 ? '#f5cead8a' : '#a9bbde7a'
        ctx.fillRect(belt.a * Math.cos(theta) * delta, belt.b * Math.sin(theta) * delta, size, size)
      }
    }
  }
  ctx.restore()
  return { space: movable ? backdrop.canvas : undefined, system: ctx.canvas }
}
