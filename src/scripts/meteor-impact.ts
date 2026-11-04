import { animate as tween } from "motion"
import { animate } from "motion/mini"

// Home -> about: the meteor flies onto the "More about me" link and bursts into
// a wave of pixels that covers the screen; the about page loads underneath,
// then the crater clears from the impact point and uncovers it.
// The pixels live on a tiny canvas (one canvas pixel per cell) scaled up with
// image-rendering: pixelated, so a frame costs a few thousand bytes, any screen.

const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const HEAD = { x: 10 / 32, y: 22 / 32 } // meteor head in its 32x32 box (meteor.astro)
const HEADING = 135 // the meteor points down-left: head - tail = (-20.5, 20.5)
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]
// The meteor's colors, hot to cool: each cell of the crater cools down
// through them during the time it stays on screen
const COLORS = ["#fff4cf", "#ffd166", "#ff9f43", "#ff6b6b", "#c56cf0", "#7c5cff"]
const JITTER = 0.2 // dithered offset of each cell's distance, so the fronts are ragged
const CURVE = 1.6 // >1: both fronts burst out fast, then slow down near the edges
const COVER = 0.6 // seconds for the crater to cover the screen (then the page swaps)
const CLEAR = 0.7 // seconds for the clearing to uncover the new page

type Wave = {
  canvas: HTMLCanvasElement
  image: ImageData
  lit: Float32Array // when each cell lights up (s after the impact)
  gone: Float32Array // when it disappears (s after the clearing starts)
  life: Float32Array // how long it should stay on screen: its colors span that
  clock: number // s since the impact
  clearing?: number // clock value when the clearing started
}
let layer: HTMLElement | undefined // fixed layer on <html>, outside the swapped <body>
let wave: Wave | undefined

const rgb = (hex: string) => {
  const n = parseInt(hex.trim().slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

const box = (style: Partial<CSSStyleDeclaration>) => {
  const element = document.createElement("div")
  Object.assign(element.style, { position: "fixed", left: "0", top: "0" }, style)
  return element
}

type Running = { stop: () => void }
let running: Running[] = [] // tweens that draw on the layer

function removeLayer() {
  for (const animation of running) animation.stop()
  layer?.remove()
  layer = wave = undefined
  running = []
}

// One cell per canvas pixel; both fronts reach a cell by its distance from
// the impact plus its Bayer offset
function createWave(x: number, y: number): Wave {
  const cell = Math.round(Math.min(24, Math.max(12, Math.min(innerWidth, innerHeight) / 30)))
  // slack under the bottom edge for mobile toolbars that resize the viewport
  const height = Math.max(innerHeight, visualViewport?.height ?? 0) * 1.15
  const cols = Math.ceil(innerWidth / cell)
  const rows = Math.ceil(height / cell)
  const canvas = document.createElement("canvas")
  canvas.width = cols
  canvas.height = rows
  Object.assign(canvas.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${cols * cell}px`,
    height: `${rows * cell}px`,
    imageRendering: "pixelated",
  })

  const cx = x / cell
  const cy = y / cell
  const far = Math.hypot(Math.max(cx, cols - cx), Math.max(cy, rows - cy))
  const lit = new Float32Array(cols * rows)
  const gone = new Float32Array(cols * rows)
  const life = new Float32Array(cols * rows)
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c
      const distance = Math.hypot(c + 0.5 - cx, r + 0.5 - cy) / far
      const reach = (distance * (1 - JITTER) + (BAYER[r % 4][c % 4] / 16) * JITTER) ** CURVE
      lit[i] = reach * COVER
      gone[i] = reach * CLEAR
      life[i] = COVER - lit[i] + gone[i] // if the page swaps right when covered
    }
  const image = canvas.getContext("2d")!.createImageData(cols, rows)
  return { canvas, image, lit, gone, life, clock: 0 }
}

const COLOR_BYTES = COLORS.map(rgb)

// A cell shows up when the crater reaches it, cools down through the meteor
// colors and disappears when the clearing reaches it, uncovering the page
function draw({ canvas, image, lit, gone, life, clock, clearing }: Wave) {
  const { data } = image
  for (let i = 0; i < lit.length; i++) {
    const age = clock - lit[i]
    if (age < 0 || (clearing !== undefined && clock - clearing >= gone[i])) {
      data[i * 4 + 3] = 0
      continue
    }
    // stays on the last violet if the page takes longer to arrive
    data.set(COLOR_BYTES[Math.min(COLORS.length - 1, Math.floor((age / life[i]) * COLORS.length))], i * 4)
    data[i * 4 + 3] = 255
  }
  canvas.getContext("2d")!.putImageData(image, 0, 0)
}

// Runs the crater's clock (a long linear tween, stopped by removeLayer).
// Resolves once the screen is covered; removes the layer once cleared.
function play(w: Wave) {
  return new Promise<void>((covered) => {
    running.push(
      tween(0, 60, {
        duration: 60,
        ease: "linear",
        onUpdate: (clock) => {
          w.clock = clock
          draw(w)
          if (clock >= COVER) covered()
          if (w.clearing !== undefined && clock - w.clearing >= CLEAR) removeLayer()
        },
      })
    )
  })
}

// Debris: square pixels thrown up and out of the crater, falling back under
// gravity and cooling down through the meteor colors. Full-resolution canvas
// above the wave; fewer pieces on small screens.
function debris(x: number, y: number) {
  const ratio = Math.min(devicePixelRatio, 2)
  const canvas = document.createElement("canvas")
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%" })
  const context = canvas.getContext("2d")!
  context.scale(ratio, ratio)

  const GRAVITY = 1800
  const pieces = Array.from({ length: innerWidth < 640 ? 45 : 90 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.7 // mostly upward
    const speed = 250 + Math.random() * 950
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 * (1 + Math.floor(Math.random() * 3)), // 3, 6 or 9px, like the meteor's pixels
      life: 0.6 + Math.random() * 0.9,
    }
  })
  const DURATION = 1.5
  return {
    canvas,
    animation: tween(0, DURATION, {
      duration: DURATION,
      ease: "linear",
      onUpdate: (t) => {
        context.clearRect(0, 0, innerWidth, innerHeight)
        for (const { vx, vy, size, life } of pieces) {
          if (t > life) continue
          // snapped to a 3px grid so they move like pixels, not smoothly
          const px = Math.round((x + vx * t) / 3) * 3
          const py = Math.round((y + vy * t + (GRAVITY * t * t) / 2) / 3) * 3
          context.fillStyle = COLORS[Math.min(COLORS.length - 1, Math.floor((t / life) * COLORS.length))]
          context.fillRect(px - size / 2, py - size / 2, size, size)
        }
      },
    }),
  }
}

// The page jolts on impact, then settles (the content column only: fixed
// elements would jump if their ancestor got a transform)
function shake() {
  const column = document.querySelector("main")?.parentElement
  if (!column) return
  const offsets = [10, -8, 6, -4, 2, 0]
  animate(
    column,
    { transform: ["none", ...offsets.map((o, i) => `translate(${o}px, ${i % 2 ? o : -o}px)`)] },
    { duration: 0.5, ease: "easeOut" }
  )
}

async function impact(link: Element) {
  const target = (link.querySelector(".mini") ?? link).getBoundingClientRect()
  const tx = target.left + target.width / 2
  const ty = target.top + target.height / 2

  // Catches clicks until the about page is in
  layer = box({ inset: "0", zIndex: "100" })
  document.documentElement.append(layer)

  // Flight: a copy of the meteor, from its spot (or above the top-right corner
  // once scrolled out of view) to the link, turning head first on the way
  const meteor = document.querySelector<HTMLElement>("[data-meteor]")
  if (meteor) {
    let { left, top, width, height } = meteor.getBoundingClientRect()
    if (top + height < 0) [left, top] = [innerWidth - width * 0.8, -height]
    const flyer = box({
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
      transformOrigin: `${HEAD.x * 100}% ${HEAD.y * 100}%`,
    })
    flyer.append(meteor.firstElementChild!.cloneNode(true))
    layer.append(flyer)
    meteor.style.opacity = "0"

    const dx = tx - (left + width * HEAD.x)
    const dy = ty - (top + height * HEAD.y)
    const turn = (Math.atan2(dy, dx) * 180) / Math.PI - HEADING
    // A slow wind-up, then it speeds up as it falls; longer trips take longer
    await animate(
      flyer,
      { transform: ["none", `translate(${dx}px, ${dy}px) rotate(${turn}deg) scale(0.75)`] },
      { duration: Math.min(1.2, Math.max(0.85, Math.hypot(dx, dy) / 700)), ease: [0.6, 0, 0.85, 0.35] }
    )
    flyer.remove()
  }

  // Impact: the page jolts, debris flies, and the pixel wave covers the screen
  shake()
  wave = createWave(tx, ty)
  const thrown = debris(tx, ty)
  layer.append(wave.canvas, thrown.canvas)
  running.push(thrown.animation)
  thrown.animation.finished.then(() => thrown.canvas.remove())
  await play(wave)
}

// Only a plain click on the link (Cmd/middle-click, back/forward and the
// language switch never get here). The page loads during the animation.
document.addEventListener("astro:before-preparation", (event) => {
  const link = event.sourceElement?.closest("[data-meteor-link]")
  if (!link || event.navigationType !== "push" || reduced.matches) return
  const load = event.loader
  event.loader = async () => {
    try {
      await Promise.all([load(), impact(link)])
    } catch (error) {
      removeLayer()
      throw error
    }
  }
})

// The screen is covered: no root crossfade (it would show through the cover,
// and the project titles' named transitions would draw above it)
document.addEventListener("astro:before-swap", (event) => {
  if (!layer) return
  event.viewTransition.ready.catch(() => {})
  event.viewTransition.skipTransition()
})

// About page in, under the crater: clear it from the impact point outward
document.addEventListener("astro:page-load", () => {
  if (!layer) return
  if (!wave) return removeLayer()
  wave.clearing = wave.clock
})
