export type Context = CanvasRenderingContext2D
export const tau = Math.PI * 2
export const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function surface(w: number, h = w): Context {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is unavailable')
  return ctx
}

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

// A repeating lattice of smoothly interpolated random values, in [-1,1].
const roll = random(8374)
const lattice = Float32Array.from({ length: 65536 }, () => roll() * 2 - 1)

export function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const k = i + j * 257
  const dx = x - i,
    dy = y - j
  const u = dx * dx * (3 - 2 * dx),
    v = dy * dy * (3 - 2 * dy)
  const a = lattice[k & 65535],
    b = lattice[(k + 1) & 65535]
  const c = lattice[(k + 257) & 65535],
    d = lattice[(k + 258) & 65535]
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v
}

export function clouds(x: number, y: number, layers = 5) {
  let a = 0.56,
    value = 0
  for (let i = 0; i < layers; i++) {
    value += a * noise(x, y)
    a *= 0.56
    const next = 1.65 * x + 1.24 * y
    y = 1.65 * y - 1.24 * x
    x = next
  }
  return value
}

export function disk(ctx: Context, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fill()
}

export function glow(ctx: Context, x: number, y: number, r: number, colors: [number, string][]) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
  colors.forEach(([at, color]) => gradient.addColorStop(at, color))
  ctx.fillStyle = gradient
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}

// A shared screen-door threshold for low-resolution surfaces and light ramps.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const dither = (x: number, y: number) => bayer[(x & 3) + 4 * (y & 3)] / 16 - 0.47

export function ink(image: ImageData, i: number, rgb: number, alpha = 255) {
  image.data[i] = rgb >> 16
  image.data[i + 1] = (rgb >> 8) & 255
  image.data[i + 2] = rgb & 255
  image.data[i + 3] = alpha
}
