// NOTE: fixed seeds, so every stroke stays the same between builds.

export type Rng = () => number

export function rng(seed: number): Rng {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seedOf(text: string): number {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

const jitter = (r: Rng, amount: number) => (r() - 0.5) * 2 * amount

const n = (value: number) => Math.round(value * 100) / 100

export function line(r: Rng, w: number, y: number, a: number): string {
  return `M${n(jitter(r, 0.8))} ${n(y + jitter(r, a))} Q ${n(w * 0.5 + jitter(r, w * 0.1))} ${n(y + jitter(r, a * 1.5))}, ${n(w + jitter(r, 1))} ${n(y + jitter(r, a))}`
}

// NOTE: pass Math.random for a new stroke on every render.
export function scribble(r: Rng, w: number, y: number, a: number): string {
  const segments = 3 + Math.floor(r() * 3)
  const slope = jitter(r, a)
  const points: [number, number][] = []
  for (let i = 0; i <= segments; i++) {
    const end = i === 0 || i === segments
    const x = (w * i) / segments + (end ? jitter(r, 1.5) : jitter(r, w * 0.05))
    points.push([x, y + (slope * i) / segments + jitter(r, a * 0.6)])
  }
  const mid = (i: number) =>
    `${n((points[i][0] + points[i + 1][0]) / 2)} ${n((points[i][1] + points[i + 1][1]) / 2)}`
  let d = `M${n(points[0][0])} ${n(points[0][1])}`
  for (let i = 1; i < points.length - 1; i++) {
    d += ` Q ${n(points[i][0])} ${n(points[i][1])}, ${mid(i)}`
  }
  const last = points[points.length - 1]
  return `${d} L ${n(last[0])} ${n(last[1])}`
}

export function box(r: Rng, x: number, y: number, w: number, h: number, a: number): string {
  const o = 2
  return [
    `M${n(x - o)} ${n(y + jitter(r, a))} Q ${n(x + w / 2)} ${n(y + jitter(r, a * 1.3))}, ${n(x + w + o)} ${n(y + jitter(r, a))}`,
    `M${n(x + w + jitter(r, a))} ${n(y - o)} Q ${n(x + w + jitter(r, a * 1.3))} ${n(y + h / 2)}, ${n(x + w + jitter(r, a))} ${n(y + h + o)}`,
    `M${n(x + w + o)} ${n(y + h + jitter(r, a))} Q ${n(x + w / 2)} ${n(y + h + jitter(r, a * 1.3))}, ${n(x - o)} ${n(y + h + jitter(r, a))}`,
    `M${n(x + jitter(r, a))} ${n(y + h + o)} Q ${n(x + jitter(r, a * 1.3))} ${n(y + h / 2)}, ${n(x + jitter(r, a))} ${n(y - o)}`,
  ].join(" ")
}

export function ring(r: Rng, cx: number, cy: number, radius: number, a: number): string {
  const steps = 9
  const start = r() * 6
  const points: [number, number][] = []
  for (let i = 0; i <= steps + 1; i++) {
    const t = start + i * ((Math.PI * 2) / steps)
    const rr = radius + jitter(r, a)
    points.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr])
  }
  const mid = (i: number) =>
    `${n((points[i][0] + points[i + 1][0]) / 2)} ${n((points[i][1] + points[i + 1][1]) / 2)}`
  let d = `M${mid(0)}`
  for (let i = 1; i < points.length - 1; i++) {
    d += ` Q ${n(points[i][0])} ${n(points[i][1])}, ${mid(i)}`
  }
  return d
}

export function loop(r: Rng, a: number): string {
  const steps = 12
  const start = Math.PI * (0.6 + r() * 0.15)
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55
  const points: [number, number][] = []
  for (let i = 0; i <= steps + 1; i++) {
    const t = start + i * ((Math.PI * 2) / steps)
    const k = 46 + jitter(r, a) + (i > steps ? 2.5 : 0)
    points.push([50 + curve(Math.cos(t)) * k, 50 + curve(Math.sin(t)) * k])
  }
  const mid = (i: number) =>
    `${n((points[i][0] + points[i + 1][0]) / 2)} ${n((points[i][1] + points[i + 1][1]) / 2)}`
  let d = `M${mid(0)}`
  for (let i = 1; i < points.length - 1; i++) {
    d += ` Q ${n(points[i][0])} ${n(points[i][1])}, ${mid(i)}`
  }
  return d
}

export { jitter, n as round }
