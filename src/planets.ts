import type { Biome, Planet } from './system.ts'
import type { Style } from './layout.ts'
import { clamp, clouds, dither, ink, noise, surface, tau } from './paint.ts'

type MapName = 'jupiter' | 'earth' | 'mars' | 'moon'
type Maps = Record<MapName, ImageData>

async function loadMap(name: MapName) {
  const img = new Image()
  img.src = './maps/' + name + '.jpg'
  await img.decode()
  const ctx = surface(img.width, img.height)
  ctx.drawImage(img, 0, 0)
  return ctx.getImageData(0, 0, img.width, img.height)
}

export async function readMaps(): Promise<Maps> {
  const [earth, jupiter, moon, mars] = await Promise.all([
    loadMap('earth'),
    loadMap('jupiter'),
    loadMap('moon'),
    loadMap('mars'),
  ])
  return { earth, jupiter, moon, mars }
}

const mapsFor: Record<Biome, MapName> = {
  dunes: 'mars',
  copper: 'mars',
  lunar: 'moon',
  terra: 'earth',
  ocean: 'earth',
  gas: 'jupiter',
  frost: 'jupiter',
  amethyst: 'jupiter',
}

// Shadow to highlight. The middle two colors double as water and shoreline.
const ramps: Record<Biome, number[]> = {
  gas: [0x261939, 0x563054, 0x9e4855, 0xda7655, 0xffac63, 0xffda91, 0xfff1ca],
  amethyst: [0x211744, 0x452675, 0x7545a5, 0x9a5cdb, 0xd18dff, 0xffb6ea, 0xffeed9],
  frost: [0x142046, 0x223562, 0x296898, 0x51aec9, 0x7de2e4, 0xb7fdf2, 0xf5ffff],
  terra: [0x161b48, 0x243674, 0x275db6, 0x309fe0, 0x48cb97, 0xb3ec8c, 0xfffcd3],
  lunar: [0x201e3e, 0x353156, 0x534973, 0x847d9d, 0xb5adc1, 0xddd4d1, 0xfff4e9],
  copper: [0x301c45, 0x622556, 0xa02c5a, 0xd7474c, 0xf8784e, 0xffad6a, 0xffe6a1],
  dunes: [0x301b39, 0x652744, 0xa33943, 0xe56436, 0xfc9346, 0xffc46a, 0xffe6bb],
  ocean: [0x121744, 0x262977, 0x303db0, 0x3268e2, 0x5ca7ff, 0x8feaff, 0xe2fff6],
}

function terrain(p: Planet, x: number, y: number, z: number) {
  const s = p.seed % 177
  const u = Math.atan2(x, z)
  const v = Math.asin(clamp((y + 1) / 2) * 2 - 1)
  const n = clouds(u * 3.1 + s, v * 3.8, 3)
  const crag = clouds(7 * u, s + v * 8, 2)
  if (mapsFor[p.biome] === 'jupiter') {
    // Deform the bands around a tiny oval vortex.
    const storm = Math.hypot((x - 0.31) * 0.82, (y - 0.31) * 1.5)
    if (storm < 0.19) return storm < 0.11 ? -1.6 : 1.4
    const latitude = v + 0.043 * n + 0.032 * Math.sin(6 * u) + 0.09 * Math.exp(-storm * 7)
    return 0.8 * Math.sin(latitude * 16 + s) + 0.6 * noise(s, latitude * 21) + 0.45 * crag
  }
  if (p.biome === 'terra' || p.biome === 'ocean') {
    if (clouds(u * 3 + s + 0.6 * v, v * 10, 3) > 0.39) return 2.5
    return (n > 0.065 ? 0.77 + n : -0.9 + n) + crag * 0.23
  }
  if (p.biome === 'lunar') {
    for (const [a, b, r] of [
      [-0.2, 0.22, 0.34],
      [0.12, -0.65, 0.12],
      [0.51, -0.2, 0.22],
      [-0.65, -0.29, 0.13],
    ]) {
      const d = Math.hypot(a - x, b - y) / r
      if (d < 1.15) return d > 0.84 ? 1 : -1.2
    }
  }
  return 1.45 * n + 0.7 * crag + 0.53 * Math.sin(13 * (v + n * 0.4))
}

function photometry(
  image: ImageData,
  i: number,
  p: Planet,
  maps: Maps,
  x: number,
  y: number,
  z: number,
  light: number,
  shadow: boolean,
) {
  const family = mapsFor[p.biome]
  const map = maps[family]
  const offset = p.biome === 'gas' ? 0.59 + (p.seed % 90) / 1000 : (p.seed % 997) / 997
  const u = (1 + offset + Math.atan2(x, z) / tau) % 1
  let v = 0.5 + Math.asin(y) / Math.PI
  if (family === 'jupiter') v = 0.0625 + v * 0.875
  const k = 4 * (Math.floor(u * map.width) + Math.floor(v * map.height) * map.width)
  let r = map.data[k],
    g = map.data[k + 1],
    b = map.data[k + 2]
  const l = 0.3 * r + 0.57 * g + 0.13 * b
  // Contrast and false color for fictional worlds. Keep the high-frequency albedo.
  switch (p.biome) {
    case 'gas':
      r = 1.31 * r
      g = 1.41 * g - 42
      b = 1.28 * b - 54
      break
    case 'dunes':
      r = 1.72 * r - 37
      g = 1.28 * g - 31
      b = 0.83 * b - 26
      break
    case 'copper':
      r = 1.68 * r - 19
      g = 1.12 * g - 58
      b = b * 0.9 - 32
      break
    case 'frost':
      r = 1.37 * l - 120
      g = 1.35 * l - 4
      b = 1.38 * l + 32
      break
    case 'amethyst':
      r = 1.41 * l - 72
      g = 1.15 * l - 78
      b = 1.25 * l + 18
      break
    case 'lunar':
      r = 1.5 * l - 43
      g = 1.42 * l - 41
      b = 1.35 * l - 39
      break
    case 'terra':
      r *= 0.94
      g *= 1.1
      b *= 1.25
      break
    case 'ocean':
      r = l * 0.69 - 23
      g = l * 1.07 - 24
      b = l * 1.16 + 68
      break
  }
  const flux = Math.pow(Math.max(0, light), 0.66) * (shadow ? 0.72 : 1.12)
  const rim = (1 - z) ** 3 * (0.13 + Math.max(0, light)) * (family === 'moon' ? 0.34 : 1)
  const haze = family === 'earth' ? (1 - z) ** 1.7 * flux : 0
  image.data[i] = 4 + r * (0.045 + flux) + rim * 230 + haze * 32
  image.data[i + 1] = 6 + g * (0.054 + 0.97 * flux) + rim * 206 + haze * 100
  image.data[i + 2] = 12 + b * (0.082 + 0.94 * flux) + rim * 186 + haze * 177
  image.data[i + 3] = 255
}

function drawRing(
  image: ImageData,
  i: number,
  p: Planet,
  style: Style,
  x: number,
  y: number,
  sunX: number,
  sunY: number,
) {
  const z = y / 0.32
  const distance = Math.hypot(x, z)
  if (distance < 1.27 || distance > 2.14 || (distance > 1.82 && distance < 1.9)) return
  const dot = x * sunX + y * sunY + z * 0.39
  const shadow = dot < 0 && distance * distance - dot * dot < 1
  if (style === 'realism') {
    const grain = 0.16 * noise(distance * 176, 82) + 0.1 * noise(distance * 37, 61)
    const density = distance < 1.42 ? 0.33 : distance < 1.81 ? 0.93 : 0.64
    const f = (shadow ? 0.22 : 0.96) * (density + grain)
    const cold = p.biome === 'frost'
    image.data[i] = (cold ? 159 : 255) * f
    image.data[i + 1] = (cold ? 222 : 223) * f
    image.data[i + 2] = (cold ? 255 : 182) * f + 12
    image.data[i + 3] = 255 * clamp(density + grain + 0.1)
  } else if (style === 'atlas') {
    ink(image, i, Math.floor(distance * 26) % 2 ? 0x7b5636 : 0xcfb687)
  } else {
    const color = distance < 1.4 || distance > 2 ? 3 : distance < 1.65 ? 5 : 6
    ink(image, i, ramps[p.biome][shadow ? 1 : color])
  }
}

// Orthographic ray/sphere intersection, rotated into the planet's equatorial plane.
// A small cache in the scene reuses each lit sprite until the light changes direction.
export function planetSprite(p: Planet, style: Style, angle: number, radius: number, maps?: Maps) {
  const pixel = style === 'pixel'
  const r = pixel ? Math.max(8, Math.round(radius * 0.56)) : Math.ceil(Math.max(24, radius * 2.7))
  const half = Math.ceil(r * (p.rings ? 2.2 : 1.04))
  const ctx = surface(2 * half)
  const image = ctx.createImageData(2 * half, 2 * half)
  const tilt = p.rings ? (p.biome === 'frost' ? 0.51 : -0.36) : ((p.seed % 107) - 53) / 130
  const cos = Math.cos(tilt),
    sin = Math.sin(tilt)
  const sunX = Math.cos(angle - tilt) * 0.92,
    sunY = Math.sin(angle - tilt) * 0.92
  for (let j = 0; j < 2 * half; j++)
    for (let k = 0; k < 2 * half; k++) {
      const i = (j * 2 * half + k) * 4
      const a = (k - half + 0.5) / r,
        b = (j - half + 0.5) / r
      const x = a * cos + b * sin,
        y = b * cos - a * sin
      const d = a * a + b * b
      if (d < 1) {
        const z = Math.sqrt(1 - d)
        const flux = x * sunX + y * sunY + z * 0.39
        const ringShadow = p.rings && Math.abs(y - 0.25 * z + sunY * 0.52) < 0.048 && flux > 0
        if (style === 'realism' && maps) {
          photometry(image, i, p, maps, x, y, z, flux, ringShadow)
        } else {
          const elevation = terrain(p, x, y, z)
          if (style === 'atlas') {
            const value = 0.65 - flux * 0.5 - elevation * 0.13
            const line = (j + Math.floor(0.55 * k + 12 * z)) % 7 < 4 * value
            const cross = (j + 2 * half - k) % 9 < 3 * value && value > 0.7
            ink(image, i, line || cross || z < 0.18 ? 0x2d2925 : value > 0.5 ? 0xc79665 : 0xf5dfb0)
          } else {
            const light = pixel ? flux * 2.85 + 0.51 * dither(k, j) : Math.floor(flux * 3.6 + 0.7) * 0.84
            const t = 2.18 + light + elevation * (flux < -0.14 ? 0.41 : 1) - (ringShadow ? 1.9 : 0)
            const outline = z < (pixel ? 0.33 : 0.14)
            const level = outline ? (flux > 0.27 ? 6 : 0) : Math.round(clamp(t / 6) * 6)
            ink(image, i, ramps[p.biome][level])
          }
        }
      }
      if (p.rings && (d >= 1 || y > 0)) drawRing(image, i, p, style, x, y, sunX, sunY)
    }
  ctx.putImageData(image, 0, 0)
  return { canvas: ctx.canvas, factor: half / r }
}
