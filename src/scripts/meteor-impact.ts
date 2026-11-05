import { animate as tween } from "motion"
import { animate } from "motion/mini"

const reduced = matchMedia("(prefers-reduced-motion: reduce)")
// NOTE: HEAD and HEADING follow the meteor drawn in meteor.astro.
export const HEAD = { x: 10 / 32, y: 22 / 32 }
const HEADING = 135
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]
export const COLORS = ["#fff4cf", "#ffd166", "#ff9f43", "#ff6b6b", "#c56cf0", "#7c5cff"]
const JITTER = 0.2
const CURVE = 1.6
const COVER = 0.6
const CLEAR = 0.7

type Wave = {
  canvas: HTMLCanvasElement
  image: ImageData
  lit: Float32Array
  gone: Float32Array
  life: Float32Array
  clock: number
  clearing?: number
}
// NOTE: lives on <html>, outside <body>, so it survives the router swapping the body.
let layer: HTMLElement | undefined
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
let running: Running[] = []

function removeLayer() {
  for (const animation of running) animation.stop()
  layer?.remove()
  layer = wave = undefined
  running = []
}

function createWave(x: number, y: number): Wave {
  const cell = Math.round(Math.min(24, Math.max(12, Math.min(innerWidth, innerHeight) / 30)))
  // NOTE: extra height for mobile toolbars that resize the viewport.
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
      life[i] = COVER - lit[i] + gone[i]
    }
  const image = canvas.getContext("2d")!.createImageData(cols, rows)
  return { canvas, image, lit, gone, life, clock: 0 }
}

const COLOR_BYTES = COLORS.map(rgb)

function draw({ canvas, image, lit, gone, life, clock, clearing }: Wave) {
  const { data } = image
  for (let i = 0; i < lit.length; i++) {
    const age = clock - lit[i]
    if (age < 0 || (clearing !== undefined && clock - clearing >= gone[i])) {
      data[i * 4 + 3] = 0
      continue
    }
    data.set(COLOR_BYTES[Math.min(COLORS.length - 1, Math.floor((age / life[i]) * COLORS.length))], i * 4)
    data[i * 4 + 3] = 255
  }
  canvas.getContext("2d")!.putImageData(image, 0, 0)
}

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
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.7
    const speed = 250 + Math.random() * 950
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 * (1 + Math.floor(Math.random() * 3)),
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
          const px = Math.round((x + vx * t) / 3) * 3
          const py = Math.round((y + vy * t + (GRAVITY * t * t) / 2) / 3) * 3
          context.fillStyle = COLORS[Math.min(COLORS.length - 1, Math.floor((t / life) * COLORS.length))]
          context.fillRect(px - size / 2, py - size / 2, size, size)
        }
      },
    }),
  }
}

// NOTE: only the content column shakes: fixed elements would jump if an ancestor got a transform.
export function shake() {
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

  layer = box({ inset: "0", zIndex: "100" })
  document.documentElement.append(layer)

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
    await animate(
      flyer,
      { transform: ["none", `translate(${dx}px, ${dy}px) rotate(${turn}deg) scale(0.75)`] },
      { duration: Math.min(1.2, Math.max(0.85, Math.hypot(dx, dy) / 700)), ease: [0.6, 0, 0.85, 0.35] }
    )
    flyer.remove()
  }

  shake()
  wave = createWave(tx, ty)
  const thrown = debris(tx, ty)
  layer.append(wave.canvas, thrown.canvas)
  running.push(thrown.animation)
  thrown.animation.finished.then(() => thrown.canvas.remove())
  await play(wave)
}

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

// NOTE: no view transition here: the root crossfade would show through the cover and named transitions would draw above it.
document.addEventListener("astro:before-swap", (event) => {
  if (!layer) return
  event.viewTransition.ready.catch(() => {})
  event.viewTransition.skipTransition()
})

document.addEventListener("astro:page-load", () => {
  if (!layer) return
  if (!wave) return removeLayer()
  wave.clearing = wave.clock
})
