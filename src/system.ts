import type { Fixture, Repo, User } from './github.ts'

export const biomes = ['dunes', 'frost', 'lunar', 'amethyst', 'ocean', 'terra', 'gas', 'copper'] as const
export type Biome = (typeof biomes)[number]
export const orders = {
  updated: 'Recently updated',
  stars: 'Most starred',
  newest: 'Newest first',
  oldest: 'Oldest first',
  size: 'Largest first',
  forks: 'Most forked',
  name: 'Alphabetical',
} as const
export type Sort = keyof typeof orders
export function isSort(value: unknown): value is Sort {
  return typeof value === 'string' && Object.hasOwn(orders, value)
}

/** Dimensionless surface coordinates, radii in planet units, angles in radians. */
export type PlanetDNA = {
  mineral: number
  hue: number
  tilt: number
  meridian: number
  terrain: number
  scale: number
  atmosphere: number
  clouds: number
  bands: number
  storm: { x: number; y: number; radius: number }
  craters: { x: number; y: number; radius: number }[]
  ring: { outer: number; width: number; opening: number; gap: number }
  moon: { phase: number; incline: number; speed: number; distance: number; size: number }
}
export type Planet = {
  repo: Repo
  seed: number
  biome: Biome
  mass: number
  rings: boolean
  moons: number
  dna: PlanetDNA
}
export type System = { user: User; seed: number; planets: Planet[] }

// Hash decimal IDs as strings so higher bits of large GitHub IDs also contribute.
export function seedOf(key: string): number {
  let n = 2166136261
  for (const c of key) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return n >>> 0
}

function planetFor(repo: Repo): Planet {
  const seed = seedOf('git:' + repo.id)
  // Keep the original eight families. Derive each other trait separately so
  // adding a crater or changing a sort cannot disturb the orbit or palette.
  const family = biomes[(seed % 251) % biomes.length]
  const biome = family === 'terra' && repo.language === 'HTML' ? 'ocean' : family
  const value = (key: string) => seedOf(seed + ':' + key) / 4294967296
  const rings = biome === 'gas' || biome === 'frost' ? value('rings') > 0.52 : value('halo') > 0.84
  const tilt = value(rings ? 'ring-plane' : 'axis') - 0.5
  const ringOuter = 1.7 + value('radius') * 0.44
  const language = repo.language ? (seedOf(repo.language) % 25) - 12 : 0
  const craters = biome === 'lunar' ? 3 + Math.floor(value('basins') * 5) : 0
  return {
    repo,
    seed,
    biome,
    mass: Math.min(1, Math.log10(1 + repo.size) / 6),
    rings,
    moons: Math.min(2, repo.forks_count),
    dna: {
      mineral: Math.floor(value('strata') * 5),
      hue: (language + 20 * (value('pigment') - 0.5)) * (Math.PI / 180),
      tilt: rings ? 1.15 * tilt + Math.sign(tilt) * 0.13 : 1.2 * tilt,
      meridian: value('meridian'),
      terrain: value('terrain') * 193,
      scale: 0.62 + value('scale') * 0.95,
      atmosphere: 0.25 + value('haze') * 0.75,
      clouds: value('clouds'),
      bands: 9 + Math.floor(value('band-count') * 17),
      storm: {
        x: value('storm-longitude') - 0.5,
        y: value('storm-latitude') - 0.5,
        radius: 0.1 + 0.17 * value('storms'),
      },
      craters: Array.from({ length: craters }, (_, index) => {
        const angle = value(index + '-azimuth') * 2 * Math.PI
        const distance = index ? 0.46 + 0.38 * value(index + '-distance') : 0.27
        return {
          x: distance * Math.cos(angle),
          y: distance * Math.sin(angle),
          radius: (index ? 0.065 : 0.19) + 0.14 * value(index + '-size'),
        }
      }),
      ring: {
        outer: ringOuter,
        width: (ringOuter - 1.14) * (0.54 + 0.46 * value('stripes')),
        opening: 0.19 + value('opening') * 0.21,
        gap: 0.35 + value('gap') * 0.44,
      },
      moon: {
        phase: value('moon-phase') * 2 * Math.PI,
        incline: value('moon-incline') - 0.5,
        speed: 0.17 + value('moon-speed') * 0.17,
        distance: 1.39 + value('moon-distance') * 0.29,
        size: 0.095 + value('moon-size') * 0.06,
      },
    },
  }
}

function rank(repo: Repo, sort: Sort): number {
  if (sort === 'size') return -repo.size
  if (sort === 'forks') return -repo.forks_count
  if (sort === 'stars') return -repo.stargazers_count
  const date = sort === 'updated' ? repo.pushed_at : repo.created_at
  return date ? Date.parse(date) * (sort === 'oldest' ? 1 : -1) : Infinity
}
export function makeSystem({ user, repos }: Fixture, sort: Sort = 'stars'): System {
  const planets = repos.map(planetFor)
  planets.sort((a, b) => {
    if (sort === 'name') {
      const left = a.repo.name.toLowerCase(),
        right = b.repo.name.toLowerCase()
      return (left < right ? -1 : left > right ? 1 : 0) || a.repo.id - b.repo.id
    }
    const primary = rank(a.repo, sort) - rank(b.repo, sort)
    // Keep existing shared star-ranked views reproducible.
    if (sort === 'stars')
      return primary || b.repo.forks_count - a.repo.forks_count || a.seed - b.seed || a.repo.id - b.repo.id
    return primary || a.repo.id - b.repo.id
  })
  return { user, seed: seedOf('user:' + user.id), planets }
}
