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
