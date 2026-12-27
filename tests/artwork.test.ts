import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compose, presets, type ArtOptions } from '../src/artwork.ts'
import { parseFixture } from '../src/github.ts'
import { position, styles } from '../src/layout.ts'
import { makeSystem } from '../src/system.ts'

const raw = readFileSync(new URL('../public/fixtures/nassabd.json', import.meta.url), 'utf8')
const fixture = parseFixture(JSON.parse(raw))
const sample = makeSystem(fixture)
const options: ArtOptions = {
  system: sample,
  count: 8,
  style: 'realism',
  username: true,
  stats: true,
  labels: true,
  signature: true,
  orbits: true,
}

test('export sizes and guide coordinates are fixed independently of viewport', () => {
  assert.deepEqual(Object.fromEntries(presets.map((p) => [p.id, [p.width, p.height]])), {
    linkedin: [1584, 396],
    x: [1500, 500],
    social: [1200, 630],
    square: [1080, 1080],
    hd: [1920, 1080],
    '4k': [3840, 2160],
    mobile: [1080, 1920],
    readme: [1280, 640],
  })
  for (const { guides } of presets)
    for (const { x, y, w, h } of guides) {
      assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1 && y + h <= 1)
    }
})

test('style and optional branding preserve geometry and attribution requirements', () => {
  const snapshot = structuredClone(options)
  for (const preset of presets) {
    const original = compose(preset, options)
    assert.deepEqual(original, compose(preset, options))
    for (const style of styles) {
      const result = compose(preset, { ...options, style, signature: false })
      assert.deepEqual(result.frame, original.frame)
      if (style === 'realism') assert.match(result.credit!, /NASA.*ESA.*USGS/)
      else assert.equal(result.credit, undefined)
    }
  }
  assert.deepEqual(snapshot, options)
})

test('statistics describe only displayed planets and can be hidden independently', () => {
  const social = presets.find((p) => p.id === 'social')!
  const selected = compose(social, { ...options, count: 1, username: false })
  assert.equal(selected.stats, '1 repository · 3 stars')
  assert.ok(selected.identity)
  const plain = compose(social, { ...options, stats: false, username: false })
  assert.equal(plain.stats, undefined)
  assert.equal(plain.identity, undefined)
  assert.equal(plain.frame.x, social.width / 2)
  assert.ok(selected.frame.x > plain.frame.x)
  assert.equal(compose(social, { ...options, count: 0 }).credit, undefined)
  for (const count of [NaN, -1, 1.3, 999]) assert.throws(() => compose(social, { ...options, count }))
})

test('every template clears title, footer and overlay regions at sparse and dense counts', () => {
  const system = makeSystem({
    user: { ...fixture.user, public_repos: 300 },
    // Force large radii and a moon envelope on every body, even at the edges.
    repos: Array.from({ length: 300 }, (_, i) => ({
      ...fixture.repos[i % fixture.repos.length],
      id: i + 1,
      size: 2e6,
      forks_count: 32,
    })),
  })
  for (const preset of presets)
    for (const count of [0, 1, 2, 4, 7, 8, 26, 50, 107, 300]) {
      for (const username of [true, false]) {
        const art = compose(preset, { ...options, system, count, username, stats: username })
        const { frame, width, height } = art
        assert.equal(frame.tracks.length, count)
        const bodies = [{ x: frame.x, y: frame.y, radius: frame.sun * 1.35 }]
        for (let i = 0; i < count; i++) {
          const p = position(frame, i, 0)
          if (system.planets[i].rings || system.planets[i].moons) p.radius *= 2.2
          bodies.push(p)
        }
        for (const { x, y, radius } of bodies) {
          const where = preset.id + ' · ' + count + ' bodies · ' + x + ',' + y
          assert.ok(Math.min(x, y, width - x, height - y) >= radius, where)
          for (const b of art.reserved) {
            assert.ok(
              x + radius <= b.x || x - radius >= b.x + b.w || y + radius <= b.y || y - radius >= b.y + b.h,
              where,
            )
          }
        }
      }
    }
})
