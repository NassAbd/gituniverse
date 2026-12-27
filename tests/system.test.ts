import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseFixture } from '../src/github.ts'
import { makeSystem } from '../src/system.ts'

const load = (name: string) =>
  parseFixture(
    JSON.parse(readFileSync(new URL('../public/fixtures/' + name + '.json', import.meta.url), 'utf8')),
  )
const fixture = load('nassabd')

test('a stable seed survives API reordering, renames and changing popularity', () => {
  const original = makeSystem(fixture)
  const reordered = structuredClone(fixture)
  reordered.repos.reverse()
  assert.deepEqual(makeSystem(reordered), original)
  const { repo, ...appearance } = original.planets[0]
  reordered.user.login = 'NewName'
  const updated = reordered.repos.find((r) => r.id === repo.id)!
  updated.name = 'renamed'
  updated.stargazers_count += 17
  const renamed = makeSystem(reordered)
  assert.equal(renamed.seed, original.seed)
  assert.deepEqual(
    renamed.planets.find((p) => p.repo.id === repo.id),
    { repo: updated, ...appearance },
  )
})

test('one bounded planet per repo, including null languages, archives and forks', () => {
  for (const profile of ['nassabd', 'zero', 'few', 'many']) {
    const data = load(profile)
    const { planets } = makeSystem(data)
    assert.deepEqual(new Set(planets.map((p) => p.repo.id)), new Set(data.repos.map((r) => r.id)))
    assert.equal(planets.length, data.repos.length)
    assert.ok(planets.every((p) => p.mass >= 0 && p.mass <= 1 && p.moons <= 2))
    assert.ok(planets.every((p, i) => !i || p.repo.stargazers_count <= planets[i - 1].repo.stargazers_count))
  }
})

test('the initial sample includes distinct terrain families and a ring system', () => {
  const planets = makeSystem(fixture).planets.slice(0, 8)
  assert.ok(new Set(planets.map((p) => p.biome)).size >= 5)
  assert.ok(planets.some((p) => p.rings))
})

test('planet DNA does not depend on order, display count, other repositories or rendering settings', () => {
  const full = makeSystem(fixture).planets
  const subset = { user: fixture.user, repos: fixture.repos.slice(2, 15) }
  for (const sort of ['stars', 'updated', 'oldest'] as const) {
    for (const planet of makeSystem(subset, sort).planets) {
      const match = full.find((original) => original.repo.id === planet.repo.id)!
      assert.deepEqual(planet.dna, match.dna)
      assert.ok(planet.dna.atmosphere >= 0.25 && planet.dna.atmosphere <= 1)
      assert.ok(planet.dna.ring.outer <= 2.14 && planet.dna.ring.outer >= 1.7)
      assert.ok(planet.dna.ring.outer - planet.dna.ring.width > 1)
    }
  }
})

test('oldest and recently updated sort on separate dates, placing missing dates last', () => {
  const repos = fixture.repos.slice(0, 4)
  const before = '2024-01-01T00:00:00Z'
  const after = '2025-01-01T00:00:00Z'
  const rows = [
    { ...repos[0], created_at: after, pushed_at: after },
    { ...repos[1], created_at: before, pushed_at: before },
    { ...repos[2], created_at: null, pushed_at: '2026-01-01T00:00:00Z' },
    { ...repos[3], created_at: null, pushed_at: null },
  ]
  const profile = { user: fixture.user, repos: rows }
  const created = makeSystem(profile, 'oldest')
  const updated = makeSystem(profile, 'updated')
  assert.deepEqual(
    created.planets.slice(0, 2).map((p) => p.repo.id),
    [repos[1].id, repos[0].id],
  )
  assert.deepEqual(
    updated.planets.map((p) => p.repo.id),
    [repos[2].id, repos[0].id, repos[1].id, repos[3].id],
  )
  assert.deepEqual(makeSystem({ ...profile, repos: rows.slice().reverse() }, 'oldest'), created)
  assert.deepEqual(updated.planets[0].dna, created.planets.find((p) => p.repo.id === repos[2].id)?.dna)
})

test('size, fork count and language change their own traits without reshuffling the surface', () => {
  const repo = fixture.repos[0]
  const read = (size: number, forks_count: number, language: string | null) =>
    makeSystem({
      user: fixture.user,
      repos: [{ ...repo, size, forks_count, language }],
    }).planets[0]
  const a = read(0, 0, 'Python')
  const b = read(1_000_000, 76, 'TypeScript')
  assert.deepEqual([a.mass, a.moons, b.mass, b.moons], [0, 0, 1, 2])
  assert.notEqual(a.dna.hue, b.dna.hue)
  assert.deepEqual({ ...a.dna, hue: b.dna.hue }, b.dna)
  assert.equal(read(999, 1, null).mass, 0.5)
})

test('coarse visual signatures stay diverse even with identical metadata and sequential IDs', () => {
  const many = load('many')
  const synthetic = {
    user: { ...fixture.user, public_repos: 300 },
    repos: Array.from({ length: 300 }, (_, i) => ({
      ...fixture.repos[0],
      id: 8_000_000_000 + i,
      name: 'module-' + i,
      language: 'Python',
    })),
  }
  // Adjacent one-character seed suffixes formerly placed almost every storm
  // on the same diagonal even though their numeric coordinates were unique.
  const storms = makeSystem(synthetic).planets.map((p) => p.dna.storm)
  assert.ok(storms.filter(({ x, y }) => Math.abs(x - y) > 0.25).length > storms.length / 3)
  for (const profile of [
    load('few'),
    fixture,
    { ...many, repos: many.repos.slice(0, 50) },
    many,
    synthetic,
  ]) {
    const { planets } = makeSystem(profile)
    // Quantize only visible traits. A unique numeric seed alone is insufficient.
    const distinct = new Set(
      planets.map(({ biome, rings, dna }) =>
        [biome, dna.mineral, rings, Math.round(dna.tilt * 4), Math.floor(dna.scale * 3)].join('/'),
      ),
    )
    assert.ok(distinct.size / planets.length >= 0.8, 'low diversity at ' + planets.length)
    if (planets.length >= 26) {
      assert.ok(planets.some((p) => p.rings && !['gas', 'frost'].includes(p.biome)))
      assert.ok(planets.some((p) => !p.rings && ['gas', 'frost'].includes(p.biome)))
    }
  }
})

test('all seven orders use the indicated metadata, with stable ties and missing dates last', () => {
  const rows = ['beta', 'Alpha', 'gamma'].map((name, i) => ({
    ...fixture.repos[0],
    name,
    id: i + 1,
    size: [2, 8, 2][i],
    forks_count: [5, 5, 7][i],
    stargazers_count: [8, 2, 1][i],
    pushed_at: [null, '2021-01-01T00:00:00Z', '2022-01-01T00:00:00Z'][i],
    created_at: ['2021-01-01T00:00:00Z', null, '2020-01-01T00:00:00Z'][i],
  }))
  const expected = {
    updated: [3, 2, 1],
    stars: [1, 2, 3],
    newest: [1, 3, 2],
    oldest: [3, 1, 2],
    size: [2, 1, 3],
    forks: [3, 1, 2],
    name: [2, 1, 3],
  }
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    const sorted = makeSystem({ user: fixture.user, repos: rows }, key)
    assert.deepEqual(
      sorted.planets.map((p) => p.repo.id),
      expected[key],
    )
    assert.deepEqual(makeSystem({ user: fixture.user, repos: rows.toReversed() }, key), sorted)
    for (const p of sorted.planets)
      assert.deepEqual(p.dna, makeSystem({ user: fixture.user, repos: [p.repo] }).planets[0].dna)
  }
})
