import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseFixture } from '../src/github.ts'
import { makeSystem } from '../src/system.ts'
import { layout, position } from '../src/layout.ts'

function sample(name: string) {
  return makeSystem(
    parseFixture(
      JSON.parse(readFileSync(new URL('../public/fixtures/' + name + '.json', import.meta.url), 'utf8')),
    ),
  )
}

test('the initial frame separates discs from each other and the star at all reference counts', () => {
  const primary = sample('nassabd').planets
  for (const planets of [primary.slice(0, 8), primary, sample('many').planets]) {
    for (const [w, h] of [
      [1440, 820],
      [1024, 690],
      [390, 720],
    ]) {
      const frame = layout(w, h, planets)
      const bodies = [{ x: frame.x, y: frame.y, radius: frame.sun }]
      frame.tracks.forEach((_, i) => {
        const current = position(frame, i, 0)
        for (const other of bodies) {
          assert.ok(
            Math.hypot(current.x - other.x, current.y - other.y) > current.radius + other.radius,
            'overlap at ' + w + 'px, planet ' + i,
          )
        }
        bodies.push(current)
      })
    }
  }
})

test('all planets remain on screen across a range of phases and device sizes', () => {
  const { planets } = sample('many')
  for (const [w, h] of [
    [1440, 820],
    [320, 520],
    [390, 720],
    [720, 300],
  ]) {
    for (const count of [0, 1, 8, 26, 107]) {
      const frame = layout(w, h, planets.slice(0, count))
      assert.equal(frame.tracks.length, count)
      for (let i = 0; i < count; i++) {
        for (let t = 0; t < 500; t += 7) {
          const { x, y, radius } = position(frame, i, t)
          assert.ok(Math.min(x, y, w - x, h - y) >= radius, w + 'px, planet ' + i)
        }
      }
    }
  }
})

test('short screens leave room for the profile and playback controls', () => {
  const eight = sample('nassabd').planets.slice(0, 8)
  for (const [w, h, top, bottom] of [
    [320, 456, 62, 72],
    [568, 268, 43, 55],
    [844, 338, 43, 55],
  ]) {
    const frame = layout(w, h, eight)
    for (let i = 0; i < eight.length; i++) {
      for (let t = 0; t < 500; t += 7) {
        const { y, radius } = position(frame, i, t)
        assert.ok(y - radius >= top && y + radius <= h - bottom, w + 'px, planet ' + i)
      }
    }
  }
})
