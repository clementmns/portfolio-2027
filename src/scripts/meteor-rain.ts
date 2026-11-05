import { animate as tween } from "motion"
import { animate } from "motion/mini"
import { COLORS, HEAD, shake } from "@/scripts/meteor-impact"

const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const SPEED = 1400
const DURATION = 8
const FADE = 0.8
const FLARE = 0.8
const HIT = 3
const PEAK = 1.3
const DARK = 0.65
const RESTORE = DURATION - 1.6
// NOTE: same colors as the crash into the about link, coolest first.
const FLAME = [...COLORS].reverse()
// NOTE: the fire moves one row per step, at a fixed rate so it looks the same on 60 Hz and 120 Hz screens.
const STEP = 1 / 30
const SMOKE = ["#3a2420", "#2b1612", "#1c0e0b", "#120807"]
const ASH = ["#8a8580", "#5d5955", "#b8b2aa"]
let raining = false

const color = (progress: number) => COLORS[Math.min(COLORS.length - 1, Math.max(0, Math.floor(progress * COLORS.length)))]

// NOTE: flame height as a share of the screen: creeps up during the rain, swallows everything after the big hit, then dies down.
function level(t: number) {
  if (t < HIT) return 0.16 + 0.24 * (t / HIT)
  const age = t - HIT
  return Math.max(0, Math.min(0.4 + (PEAK - 0.4) * (age / 0.3), PEAK, PEAK * (2.5 - age)))
}

// NOTE: share of the screen covered by smoke once the big hit has darkened the sky.
function darkness(t: number) {
  if (t < HIT) return 0
  return DARK * Math.max(0, Math.min((t - HIT) / 0.4, 1, (RESTORE + 1 - t) / 1.2))
}

// NOTE: heat climbs one row per frame, drifting sideways and cooling at random, which draws flame tongues instead of flat bands.
function fire() {
  const cell = Math.round(Math.min(24, Math.max(12, Math.min(innerWidth, innerHeight) / 30)))
  const cols = Math.ceil(innerWidth / cell)
  const rows = Math.ceil(innerHeight / cell)
  const canvas = document.createElement("canvas")
  canvas.width = cols
  canvas.height = rows
  Object.assign(canvas.style, {
    position: "absolute",
    left: "0",
    top: "0",
    width: `${cols * cell}px`,
    height: `${rows * cell}px`,
    imageRendering: "pixelated",
  })
  const context = canvas.getContext("2d")!
  const heat = new Float32Array(cols * rows)
  const noise = Float32Array.from({ length: cols * rows }, Math.random)
  const cooling = new Float32Array(cols)
  const flares: { c: number; t: number }[] = []

  const flare = (x: number, t: number) => flares.push({ c: x / cell, t })
  let stepped = -STEP

  const step = (t: number, strength: number) => {
    const base = level(t)
    for (let c = 0; c < cols; c++) {
      let height = base
      for (const f of flares) {
        const age = t - f.t
        if (age > 0 && age < FLARE) height += 0.45 * (1 - age / FLARE) * Math.max(0, 1 - Math.abs(c - f.c) / 10)
      }
      // NOTE: cools by 1 / (height * rows) per row on average, so the flames reach about height * rows.
      cooling[c] = 2 / Math.max(0.5, height * rows)
      heat[(rows - 1) * cols + c] = height > 0.02 ? strength : 0
    }
    for (let r = 1; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const drift = Math.min(cols - 1, Math.max(0, c + Math.floor(Math.random() * 3) - 1))
        heat[(r - 1) * cols + drift] = Math.max(0, heat[r * cols + c] - Math.random() * cooling[c])
      }
  }

  const draw = (t: number, strength: number) => {
    for (; stepped + STEP <= t; stepped += STEP) step(stepped + STEP, strength)
    context.clearRect(0, 0, cols, rows)
    const smoke = darkness(t)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const h = heat[r * cols + c]
        // NOTE: a few slow sine waves give drifting cloud shapes, the per-cell noise roughens their edges.
        const cloud =
          (Math.sin(c * 0.3 + t * 0.8) + Math.sin(r * 0.4 + c * 0.12 + t * 1.6) + Math.sin((c - r) * 0.2 - t)) / 6 + 0.5
        const thickness = smoke - cloud * 0.8 - noise[r * cols + c] * 0.2
        if (h > 0.06) context.fillStyle = FLAME[Math.min(FLAME.length - 1, Math.floor(h * FLAME.length))]
        else if (thickness > 0) context.fillStyle = SMOKE[Math.min(SMOKE.length - 1, Math.floor(thickness * 8))]
        else continue
        context.fillRect(c, r, 1, 1)
      }
  }
  return { canvas, draw, flare }
}

type Piece = {
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  sway: number
  born: number
  life: number
  size: number
  tint?: string
}

function particles() {
  const ratio = Math.min(devicePixelRatio, 2)
  const canvas = document.createElement("canvas")
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%" })
  const context = canvas.getContext("2d")!
  context.scale(ratio, ratio)

  const pieces: Piece[] = Array.from({ length: innerWidth < 640 ? 40 : 80 }, () => {
    const life = 0.8 + Math.random() * 1.2
    return {
      x: Math.random() * innerWidth,
      y: innerHeight,
      vx: 0,
      vy: -(120 + Math.random() * 240),
      gravity: 0,
      sway: 12,
      born: Math.random() * (DURATION - life),
      life,
      size: 3 * (1 + Math.floor(Math.random() * 2)),
    }
  })

  for (let i = 0; i < (innerWidth < 640 ? 60 : 120); i++) {
    const life = 1.5 + Math.random() * 1.5
    pieces.push({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight * 0.7 - 20,
      vx: 0,
      vy: 40 + Math.random() * 80,
      gravity: 0,
      sway: 18,
      born: HIT + 0.3 + Math.random() * Math.max(0, DURATION - 0.9 - life - HIT),
      life,
      size: 3 * (1 + Math.floor(Math.random() * 2)),
      tint: ASH[Math.floor(Math.random() * ASH.length)],
    })
  }

  const burst = (x: number, y: number, born: number, count: number, spread: number, power: number) => {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread
      const speed = (300 + Math.random() * 900) * power
      pieces.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 1800,
        sway: 0,
        born,
        life: 0.6 + Math.random() * 0.8,
        size: 3 * (2 + Math.floor(Math.random() * 3)),
      })
    }
  }

  const draw = (t: number) => {
    context.clearRect(0, 0, innerWidth, innerHeight)
    for (const { x, y, vx, vy, gravity, sway, born, life, size, tint } of pieces) {
      const age = t - born
      if (age < 0 || age > life) continue
      const px = Math.round((x + vx * age + Math.sin(x + age * 4) * sway) / 3) * 3
      const py = Math.round((y + vy * age + (gravity * age * age) / 2) / 3) * 3
      context.fillStyle = tint ?? color(age / life)
      context.fillRect(px - size / 2, py - size / 2, size, size)
    }
  }
  return { canvas, draw, burst }
}

const box = (size: number, style: Partial<CSSStyleDeclaration> = {}) => {
  const element = document.createElement("div")
  Object.assign(element.style, { position: "absolute", left: "0", top: "0", width: `${size}px`, height: `${size}px` }, style)
  return element
}

// NOTE: only the outermost blocks fall, a paragraph inside a falling list item already moves with it.
function collapse(back: number) {
  const blocks = [...document.querySelectorAll<HTMLElement>("main :is(h1, h2, h3, p, li, .about-link)")]
  for (const block of blocks.filter((block) => !blocks.some((other) => other !== block && other.contains(block)))) {
    const fall = `translate(${(Math.random() - 0.5) * 60}px, ${40 + Math.random() * 160}px) rotate(${(Math.random() - 0.5) * 30}deg)`
    const duration = 0.5 + Math.random() * 0.3
    animate(block, { transform: ["none", fall] }, { duration, delay: Math.random() * 0.2, ease: [0.5, 0, 0.75, 0] })
      .then(() =>
        animate(
          block,
          { transform: [fall, "none"] },
          { duration: 0.9, delay: Math.max(0, back - duration) + Math.random() * 0.3, ease: [0.16, 1, 0.3, 1] }
        )
      )
      .then(() => {
        block.style.transform = ""
      })
  }
}

// NOTE: moves the content column only, like shake(): fixed elements would jump if an ancestor got a transform.
function quake(duration: number, from: number, to: number, delay = 0) {
  const column = document.querySelector("main")?.parentElement
  if (!column) return
  const steps = Math.round(duration * 30)
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const amplitude = i === steps ? 0 : from + ((to - from) * i) / steps
    return `translate(${(Math.random() - 0.5) * 2 * amplitude}px, ${(Math.random() - 0.5) * 2 * amplitude}px)`
  })
  animate(column, { transform: frames }, { duration, delay, ease: "linear" })
}

async function rain(source: Element) {
  raining = true
  const small = innerWidth < 640
  const layer = document.createElement("div")
  Object.assign(layer.style, { position: "fixed", inset: "0", zIndex: "50", pointerEvents: "none", overflow: "hidden" })
  document.body.append(layer)

  const flames = fire()
  const sparks = particles()
  layer.append(flames.canvas, sparks.canvas)
  shake()
  let now = 0
  const clock = tween(0, DURATION, {
    duration: DURATION,
    ease: "linear",
    onUpdate: (t) => {
      now = t
      flames.draw(t, Math.max(0, Math.min(1, t / 0.4, (DURATION - t) / FADE)))
      sparks.draw(t)
    },
  })

  const falls = Array.from({ length: small ? 8 : 16 }, () => {
    const size = 44 + Math.random() * 52
    // NOTE: 45° down-left, so the head drops as far as it moves left; it lands on the bottom edge somewhere on screen.
    const drop = innerHeight + size * (1 - HEAD.y)
    const land = Math.random() * innerWidth
    const x = land + drop - size * HEAD.x
    const y = -size
    const speed = SPEED * (0.8 + Math.random() * 0.5)

    const flyer = box(size)
    flyer.append(source.cloneNode(true))
    layer.append(flyer)
    return animate(
      flyer,
      { transform: [`translate(${x}px, ${y}px)`, `translate(${x - drop}px, ${y + drop}px)`] },
      { duration: (drop * Math.SQRT2) / speed, delay: Math.random() * 2, ease: "linear" }
    ).then(() => {
      flyer.remove()
      flames.flare(land, now)
      sparks.burst(land, innerHeight, now, small ? 20 : 40, Math.PI * 0.9, 1)
      shake()
    })
  })

  // NOTE: a giant comes in from the top right at the meteor's own 45°, so it needs no rotation.
  const giant = Math.min(innerWidth, innerHeight) * 0.6
  const target = { x: innerWidth / 2, y: innerHeight * 0.55 }
  const reach = Math.max(innerWidth - target.x, target.y) + giant
  const titan = box(giant, {
    left: `${target.x - giant * HEAD.x}px`,
    top: `${target.y - giant * HEAD.y}px`,
    transform: `translate(${reach}px, ${-reach}px)`,
  })
  titan.append(source.cloneNode(true))
  layer.append(titan)
  const approach = 2.2
  quake(approach, 1, 8, HIT - approach)
  const crash = animate(
    titan,
    { transform: [`translate(${reach}px, ${-reach}px)`, "translate(0px, 0px)"] },
    { duration: approach, delay: HIT - approach, ease: [0.6, 0, 0.85, 0.35] }
  ).then(() => {
    titan.remove()
    const flash = box(0, { inset: "0", width: "auto", height: "auto", background: "#fff4cf" })
    layer.append(flash)
    animate(flash, { opacity: [1, 0] }, { duration: 1, ease: "easeOut" })
    sparks.burst(target.x, target.y, now, small ? 60 : 120, Math.PI * 2, 1.4)
    quake(1.6, 28, 0)
    collapse(RESTORE - now)
  })

  await Promise.all([...falls, crash, clock])
  layer.remove()
  raining = false
}

document.addEventListener("click", (event) => {
  const meteor = (event.target as Element).closest("[data-meteor]")
  if (!meteor?.firstElementChild || raining || reduced.matches) return
  rain(meteor.firstElementChild)
})
