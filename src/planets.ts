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

// Five mineral colorways per family. Rotate about neutral gray so lit cloud
// highlights remain white. Low-chroma lunar rock also needs a mineral wash.
const hues: Record<Biome, number[]> = {
  gas: [-40, 35, 0, 124, -68],
  amethyst: [-45, -92, 0, 39, 85],
  frost: [56, 0, -22, -71, 112],
  terra: [109, -10, -42, 0, -82],
  lunar: [0, -20, 125, 83, 42],
  copper: [-38, 86, -62, 21, 0],
  dunes: [35, 10, -16, -48, 68],
  ocean: [100, -101, -70, 0, 36],
}

function pigments(p: Planet) {
  const { mineral, hue } = p.dna
  const angle = hue + (hues[p.biome][mineral] * Math.PI) / 180
  const chroma = p.repo.archived ? 0.38 : 1 - 0.32 * clamp(Math.abs(angle) - 0.4)
  const cos = chroma * Math.cos(angle)
  const sin = (chroma * Math.sin(angle)) / Math.sqrt(3)
  const a = (1 + 2 * cos) / 3,
    b = (1 - cos) / 3 - sin,
    c = (1 - cos) / 3 + sin
  const [red, green, blue] =
    p.biome === 'lunar'
      ? [
          [1, 1, 1],
          [1.32, 0.82, 0.67],
          [0.74, 0.9, 1.3],
          [1.29, 1, 0.6],
          [0.6, 1.08, 1.15],
        ][p.repo.archived ? 0 : mineral]
      : [1, 1, 1]
  const palette = ramps[p.biome].map((rgb) => {
    const r = rgb >> 16,
      g = (rgb >> 8) & 255,
      l = rgb & 255
    const byte = (value: number) => Math.round(255 * clamp(value / 255))
    return (
      (byte((a * r + b * g + c * l) * red) << 16) |
      (byte((c * r + a * g + b * l) * green) << 8) |
      byte((b * r + c * g + a * l) * blue)
    )
  })
  return { a, b, c, red, green, blue, palette }
}
type Pigments = ReturnType<typeof pigments>

function terrain(p: Planet, x: number, y: number, z: number, painted: boolean) {
  const { terrain: s, scale, clouds: cover, bands, craters, storm } = p.dna
  const u = Math.atan2(x, z)
  const v = Math.asin(clamp((y + 1) / 2) * 2 - 1)
  const n = clouds(u * 3.1 * scale + s, v * 3.8 * scale, painted ? 2 : 3)
  const crag = painted ? Math.sin(6 * u + s + 2 * Math.cos(v * 5)) : clouds(7 * u, s + v * 8, 2)
  if (mapsFor[p.biome] === 'jupiter') {
    const vortex = Math.hypot((x - storm.x) * 0.82, (y - storm.y) * 1.5) / storm.radius
    if (vortex < 1) return vortex < 0.68 ? -1.6 : 1.4
    if (p.biome === 'frost' && Math.abs(y) > 0.69 + n * 0.22) return 1.9
    const latitude = v + (painted ? 0.1 : 0.043) * n + 0.032 * Math.sin(6 * u) + 0.09 * Math.exp(-vortex)
    return 0.8 * Math.sin(latitude * bands + s) + 0.6 * noise(s, latitude * 21) + 0.45 * crag
  }
  if (p.biome === 'terra' || p.biome === 'ocean') {
    if (clouds(u * 3 + s + 0.6 * v, v * 10, painted ? 1 : 3) > 0.49 - 0.34 * cover) return 2.5
    return (n > (p.biome === 'terra' ? 0.065 : 0.28) ? 0.77 + n : -0.9 + n) + crag * 0.23
  }
  if (p.biome === 'lunar') {
    for (const crater of craters) {
      const d = ((crater.x - x) ** 2 + (crater.y - y) ** 2) / crater.radius ** 2
      if (d < 1.2) return d > 0.69 ? 1 : -1.2
    }
  }
  if (p.biome === 'copper' && Math.abs(n + 0.07 * crag) < 0.065) return 2.9
  return 1.45 * n + 0.7 * crag + 0.53 * Math.sin(bands * (v + n * 0.4))
}

function photometry(
  image: ImageData,
  i: number,
  p: Planet,
  pigments: Pigments,
  maps: Maps,
  x: number,
  y: number,
  z: number,
  light: number,
  shadow: boolean,
) {
  const family = mapsFor[p.biome]
  const map = maps[family]
  const { atmosphere, meridian, terrain, bands, clouds: cover, scale } = p.dna
  const offset = p.biome === 'gas' ? 0.45 + meridian * 0.45 : meridian
  const u = (1 + offset + Math.atan2(x, z) / tau) % 1
  let v = 0.5 + Math.asin(y) / Math.PI
  if (family === 'jupiter') {
    const wind = 0.016 * Math.sin(v * bands + terrain) + 0.005 * noise(x * 4 + terrain, y * 8)
    v = 0.0625 + clamp(v + wind) * 0.875
  }
  // The USGS Mars thumbnail has a white 1 px border at the prime meridian.
  const column = family === 'mars' ? 1 + Math.floor(u * (map.width - 2)) : Math.floor(u * map.width)
  const k = 4 * (column + Math.floor(v * map.height) * map.width)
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
    case 'frost': {
      const ice = clamp((Math.abs(y) - 0.78 + noise(x * 11, terrain) * 0.06) * 15)
      r = 1.37 * l - 120 + 78 * ice
      g = 1.35 * l - 4 + 30 * ice
      b = 1.38 * l + 32
      break
    }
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
  if (family === 'earth') {
    const vapor = 128 * clamp(clouds(x * 5 + terrain, y * 10 * scale + meridian, 3) + cover * 0.68 - 0.58)
    r += vapor
    g += vapor
    b += vapor
  }
  // Fine volcanic rifts remain faintly visible on the unlit hemisphere.
  const lava =
    p.biome === 'copper' ? 106 * clamp(1 - 16 * Math.abs(clouds(x * scale * 3 + terrain, y * 4, 3))) : 0
  const flux = Math.pow(Math.max(0, light), 0.66) * (shadow ? 0.72 : 1.12)
  const rim = (1 - z) ** 3 * (0.13 + Math.max(0, light)) * (family === 'moon' ? 0.34 : 0.6 + atmosphere)
  const haze = family === 'earth' ? (1 - z) ** 1.7 * flux * (0.7 + atmosphere) : 0
  const { a, b: mix, c, red, green, blue } = pigments
  const rr = (a * r + mix * g + c * b) * red,
    gg = (c * r + a * g + mix * b) * green,
    bb = (mix * r + c * g + a * b) * blue
  image.data[i] = 4 + rr * (0.045 + flux) + rim * 230 + haze * 32 + lava
  image.data[i + 1] = 6 + gg * (0.054 + 0.97 * flux) + rim * 206 + haze * 100 + lava * 0.34
  image.data[i + 2] = 12 + bb * (0.082 + 0.94 * flux) + rim * 186 + haze * 177
  image.data[i + 3] = 255
}

function drawRing(
  image: ImageData,
  i: number,
  p: Planet,
  palette: number[],
  style: Style,
  x: number,
  y: number,
  sunX: number,
  sunY: number,
) {
  const { outer, width, opening, gap } = p.dna.ring
  const z = y / opening
  const distance = Math.sqrt(x * x + z * z)
  const across = (outer - distance) / width
  if (across < 0 || across > 1 || Math.abs(across - gap) < 0.054) return
  const dot = x * sunX + y * sunY + z * 0.39
  const shadow = dot < 0 && distance * distance - dot * dot < 1
  if (style === 'realism') {
    const grain = 0.16 * noise(distance * 176, p.dna.terrain) + 0.1 * noise(distance * 37, 61)
    const density = across > 0.84 ? 0.33 : across > gap ? 0.93 : 0.64
    const f = (shadow ? 0.22 : 0.96) * (density + grain)
    const color = palette[5]
    image.data[i] = (76 + 0.7 * (color >> 16)) * f
    image.data[i + 1] = (76 + 0.7 * ((color >> 8) & 255)) * f
    image.data[i + 2] = (76 + 0.7 * (color & 255)) * f + 12
    image.data[i + 3] = 255 * clamp(density + grain + 0.1)
  } else if (style === 'atlas') {
    ink(image, i, Math.floor(distance * 26) % 2 ? 0x7b5636 : 0xcfb687)
  } else {
    const color = across > 0.88 || across < 0.12 ? 3 : across > gap ? 5 : 6
    ink(image, i, palette[shadow ? 1 : color])
  }
}

// Orthographic ray/sphere intersection, rotated into the planet's equatorial plane.
// A small cache in the scene reuses each lit sprite until the light changes direction.
export function planetSprite(p: Planet, style: Style, angle: number, radius: number, maps?: Maps) {
  const pixel = style === 'pixel'
  const r = pixel
    ? Math.max(8, Math.min(56, Math.round(radius * 0.56)))
    : Math.ceil(Math.min(256, Math.max(16, radius * 2.4)))
  const half = Math.ceil(r * (p.rings ? p.dna.ring.outer + 0.02 : 1.04))
  const ctx = surface(2 * half)
  const image = ctx.createImageData(2 * half, 2 * half)
  const { tilt, mineral, atmosphere } = p.dna
  const colors = pigments(p)
  const atlasShade = p.repo.archived ? 0xbfb8a4 : [0xc79665, 0xa9afa4, 0xba9562, 0x899f9b, 0xb67755][mineral]
  const hatch = 6 + mineral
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
        const ringShadow =
          p.rings && Math.abs(y - p.dna.ring.opening * z + sunY * 0.52) < p.dna.ring.width * 0.065 && flux > 0
        if (style === 'realism' && maps) {
          photometry(image, i, p, colors, maps, x, y, z, flux, ringShadow)
        } else {
          const elevation = terrain(p, x, y, z, style === 'illustrated')
          if (style === 'atlas') {
            const value = 0.65 - flux * 0.5 - elevation * 0.17
            const line = (j + 2 * half + Math.floor(tilt * k + 0.21 * r * z)) % hatch < hatch * 0.54 * value
            const cross = (j + 2 * half - k) % (hatch + 2) < 3 * value && value > 0.7
            ink(image, i, line || cross || z < 0.18 ? 0x2d2925 : value > 0.53 ? atlasShade : 0xf5dfb0)
          } else {
            const light = pixel ? flux * 2.85 + 0.51 * dither(k, j) : Math.floor(flux * 2.5 + 0.7) * 1.11
            const t = 2.18 + light + elevation * (flux < -0.14 ? 0.41 : 1) - (ringShadow ? 1.9 : 0)
            const outline = z < (pixel ? 0.25 : 0.13) + 0.13 * atmosphere
            const level = outline ? (flux > 0.27 ? 6 : 0) : Math.round(clamp(t / 6) * 6)
            ink(image, i, colors.palette[level])
          }
        }
      }
      if (p.rings && (d >= 1 || y > 0)) drawRing(image, i, p, colors.palette, style, x, y, sunX, sunY)
    }
  ctx.putImageData(image, 0, 0)
  return { canvas: ctx.canvas, factor: half / r }
}
