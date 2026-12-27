import type { Planet } from './system.ts'

export const styles = ['realism', 'pixel', 'atlas', 'illustrated'] as const
export type Style = (typeof styles)[number]

export type Orbit = { a: number; b: number; phase: number; speed: number }
export type Frame = { x: number; y: number; sun: number; angle: number; tracks: Orbit[]; radii: number[] }
export type Point = { x: number; y: number }
export type Body = Point & { radius: number }

// An orbital tableau at t=0. One revolution takes minutes so labels stay readable.
// In portrait, swap the long axis and reserve space at both ends for controls.
const phases = [-0.52, 3.02, 1.13, 3.97, 1.99, 5.21, 0.21, 3.32]
const goldenAngle = Math.PI * (3 - Math.sqrt(5))

export function layout(w: number, h: number, planets: Planet[], controls = true): Frame {
  const portrait = h > w * 1.1
  const unit = Math.min(1.35, w / (portrait ? 650 : 1360), h / (portrait ? 1200 : 810))
  const n = planets.length
  const density = Math.min(1, Math.sqrt(8 / n))
  const scale = unit * density
  const short = controls && h < (portrait ? 650 : 420)
  const outer = portrait ? (short ? Math.max(h * 0.27, h / 2 - 95) : h * 0.365) : w * 0.435
  const minor = portrait ? w * 0.405 : short ? Math.max(h * 0.21, (h / 2 - 72) * 0.9) : h * 0.349
  const tilt = Math.min(0.25, (0.47 * minor) / outer)
  const angle = portrait ? -Math.PI / 2 + tilt : -tilt
  const tracks = planets.map(({ seed }, i) => {
    const tier = (i + 1) / Math.max(8, n)
    const lane = 0.19 + 0.81 * tier
    const base = phases[i] ?? i * goldenAngle
    return {
      a: outer * lane,
      b: minor * (0.3 + 0.7 * tier),
      phase: base + ((seed % 101) - 50) * 0.0016,
      speed: 0.009 / Math.pow(lane, 1.15),
    }
  })
  const frame = {
    x: w / 2,
    y: h * (short ? 0.485 : portrait ? 0.47 : 0.465),
    angle,
    tracks,
    sun: 75 * unit,
    radii: planets.map((p) => (15 + 31 * p.mass) * scale),
  }
  // Give each disc a clear starting position without changing its orbital radius.
  // A later conjunction is allowed, and the inspector can still reach both repos.
  const placed = [{ x: frame.x, y: frame.y, radius: frame.sun }]
  tracks.forEach((track, i) => {
    let b = position(frame, i, 0)
    for (let attempt = 0; attempt < 16; attempt++) {
      if (placed.every((p) => Math.hypot(p.x - b.x, p.y - b.y) > p.radius + b.radius + 1)) break
      track.phase += goldenAngle
      b = position(frame, i, 0)
    }
    placed.push(b)
  })
  return frame
}

export function position(frame: Frame, index: number, time: number): Body {
  const { a, b, phase, speed } = frame.tracks[index]
  const u = a * Math.cos(phase + speed * time)
  const v = b * Math.sin(phase + speed * time)
  const cos = Math.cos(frame.angle),
    sin = Math.sin(frame.angle)
  return {
    x: frame.x + cos * u - sin * v,
    y: frame.y + sin * u + cos * v,
    radius: frame.radii[index],
  }
}
