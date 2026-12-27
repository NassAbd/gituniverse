import type { Fixture, Repo, User } from './github.ts'

export const biomes = ['dunes', 'frost', 'lunar', 'amethyst', 'ocean', 'terra', 'gas', 'copper'] as const
export type Biome = (typeof biomes)[number]
export type Planet = {
  repo: Repo
  seed: number
  biome: Biome
  mass: number
  rings: boolean
  moons: number
}
export type System = { user: User; seed: number; planets: Planet[] }

// Hash decimal IDs as strings so higher bits of large GitHub IDs also contribute.
export function seedOf(key: string): number {
  let n = 2166136261
  for (const c of key) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return n >>> 0
}

export function makeSystem({ user, repos }: Fixture): System {
  const planets = repos.map((repo) => {
    const seed = seedOf('git:' + repo.id)
    // Fold the high bits into the palette index. HTML worlds favor water over land.
    const family = biomes[(seed % 251) % biomes.length]
    const biome = family === 'terra' && repo.language === 'HTML' ? 'ocean' : family
    return {
      repo,
      seed,
      biome,
      mass: Math.min(1, Math.log10(1 + repo.size) / 6),
      rings: biome === 'gas' || biome === 'frost',
      moons: Math.min(2, repo.forks_count),
    }
  })
  planets.sort(
    (a, b) =>
      b.repo.stargazers_count - a.repo.stargazers_count ||
      b.repo.forks_count - a.repo.forks_count ||
      a.seed - b.seed ||
      a.repo.id - b.repo.id,
  )
  return { user, seed: seedOf('user:' + user.id), planets }
}
