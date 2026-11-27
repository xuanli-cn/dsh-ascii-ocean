/**
 * ASCII ocean backdrop for DeepSeek Harness.
 *
 * A Client-only plugin. The Conversation's scroll body is wrapped by an
 * `conversation.hero.frame` layer, and while that body shows the blank home
 * (`hero`), the ascii-sharks simulation runs on a canvas at `z-index: -1`:
 * the Conversation root isolates stacking in that phase, so the canvas paints
 * above its background and below all Conversation content. That is the same
 * seat the shipped pixel-whale uses, and it is why the ocean sits *behind*
 * the headline and the composer instead of over them.
 *
 * The simulation and renderer come from the ascii-sharks sources unchanged;
 * only the frame loop and the canvas alpha behaviour are owned here, because a
 * hero scene paints its own stage background and a backdrop must not.
 */
import { AsciiRenderer, World } from '../upstream/src/index'

const PLUGIN_ID = 'dsh-ascii-ocean-backdrop'

/** Filled by the module factory: React comes from the shell's module table. */
let React = null

/** A small cast: two classic sharks plus one of each silhouette extreme. */
const SHARKS = [
  { kind: 'classic', size: 1 },
  { kind: 'hammerhead', size: 0.8 },
  { kind: 'classic', size: 0.64 },
  { kind: 'whale', size: 0.92 },
]

/** Fish population. Enough to school, few enough to keep the hero calm. */
const FISH = 110

const STEP = 1 / 60
const MAX_STEPS = 3
/** The sim runs at 60 Hz; the backdrop redraws at 30 Hz to stay a background. */
const MIN_FRAME_MS = 1000 / 30
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
/** Behind the hero copy, so the art can carry some presence without competing. */
const OPACITY = '0.42'

/** Controls own their clicks; only blank home space splashes the water. */
const INTERACTIVE = 'button, a, input, textarea, select, label, [contenteditable], [role="button"], [role="dialog"], [role="menu"], [role="listbox"], [data-composer-card]'

/**
 * The project's renderer asks for a black stage (`alpha: false`) and repaints
 * that stage every frame. A backdrop needs the opposite, so the context is
 * created with alpha before the base constructor can claim it (a canvas only
 * honours the first `getContext` options), the frame is cleared instead of
 * filled, and the base stage bitmap is left fully transparent.
 */
class BackdropRenderer extends AsciiRenderer {
  constructor(canvas) {
    canvas.getContext('2d', { alpha: true })
    super(canvas)
  }

  paintBackground() {
    const g = this.bg.getContext('2d')
    if (!g) return
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.bg.width, this.bg.height)
  }

  render(world, dt) {
    const g = this.ctx
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.canvas.width, this.canvas.height)
    super.render(world, dt)
  }
}

/** The Harness theme is projected as `html { color-scheme }`; follow it. */
function prefersDark() {
  const scheme = getComputedStyle(document.documentElement).colorScheme || ''
  const dark = scheme.includes('dark')
  const light = scheme.includes('light')
  if (dark !== light) return dark
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * Owns one canvas: fixed-timestep sim, resize, theme follow, pointer input,
 * pausing in a hidden tab, and a single settled frame for reduced motion.
 */
class Ocean {
  constructor(canvas) {
    this.canvas = canvas
    this.world = new World(SHARKS, FISH, true, false)
    this.renderer = new BackdropRenderer(canvas)
    this.renderer.setFontFamily(MONO)
    this.dark = prefersDark()
    this.renderer.setTheme(this.dark ? 'dark' : 'light')

    this.raf = 0
    this.last = 0
    this.acc = 0
    this.running = false
    this.disposed = false
    this.visible = !document.hidden
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas)
    this.reduced.addEventListener('change', this.onMotionPreference)
    document.addEventListener('visibilitychange', this.onVisibility)
    window.addEventListener('pointermove', this.onPointerMove, { passive: true })
    window.addEventListener('pointerdown', this.onPointerDown, { passive: true })
    document.documentElement.addEventListener('pointerleave', this.onPointerLeave)
    window.addEventListener('blur', this.onPointerLeave)
    this.themeTimer = setInterval(() => this.syncTheme(), 1000)

    this.resize()
  }

  /** Reduced motion, asked for by the reader: one settled frame, no loop. */
  get frozen() {
    return this.reduced.matches
  }

  start() {
    if (this.disposed) return
    if (this.frozen) {
      this.drawStill()
      return
    }
    if (this.running || !this.visible) return
    this.running = true
    this.last = performance.now()
    this.acc = 0
    this.raf = requestAnimationFrame(this.frame)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  destroy() {
    this.disposed = true
    this.stop()
    this.observer.disconnect()
    this.reduced.removeEventListener('change', this.onMotionPreference)
    document.removeEventListener('visibilitychange', this.onVisibility)
    window.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerdown', this.onPointerDown)
    document.documentElement.removeEventListener('pointerleave', this.onPointerLeave)
    window.removeEventListener('blur', this.onPointerLeave)
    clearInterval(this.themeTimer)
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.resize(rect.width, rect.height, dpr)
    this.world.resize(rect.width, rect.height, this.renderer.cellWidth, this.renderer.cellHeight)
    if (!this.running) this.renderer.render(this.world, STEP)
  }

  /** A still lives at a settled moment, not at the seed. */
  drawStill() {
    if (this.world.time < 4) {
      for (let i = 0; i < 240; i++) this.world.step(STEP)
    }
    this.renderer.render(this.world, STEP)
  }

  syncTheme() {
    const dark = prefersDark()
    if (dark === this.dark) return
    this.dark = dark
    this.renderer.setTheme(dark ? 'dark' : 'light')
    if (!this.running) this.renderer.render(this.world, STEP)
  }

  frame = (now) => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.frame)
    const elapsed = now - this.last
    if (elapsed < MIN_FRAME_MS) return
    const dt = Math.min(0.1, elapsed / 1000)
    this.last = now
    this.acc += dt
    let steps = 0
    while (this.acc >= STEP && steps < MAX_STEPS) {
      this.world.step(STEP)
      this.acc -= STEP
      steps++
    }
    if (steps === MAX_STEPS) this.acc = 0
    this.renderer.render(this.world, dt)
  }

  onMotionPreference = () => {
    if (this.frozen) {
      this.stop()
      this.drawStill()
    } else {
      this.start()
    }
  }

  onVisibility = () => {
    this.visible = !document.hidden
    if (this.visible) this.start()
    else this.stop()
  }

  onPointerMove = (event) => {
    const rect = this.canvas.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const pointer = this.world.pointer
    pointer.x = x
    pointer.y = y
    pointer.active = event.pointerType !== 'touch' && x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
  }

  onPointerDown = (event) => {
    if (this.frozen) return
    const target = event.target
    // The layer sits behind the Conversation: only blank home space splashes.
    if (target instanceof Element && target.closest(INTERACTIVE)) return
    const rect = this.canvas.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) this.world.splash(x, y)
  }

  onPointerLeave = () => {
    this.world.pointer.active = false
  }
}

/** The canvas element and its simulation, mounted only while the home shows. */
function OceanCanvas() {
  const canvas = React.useRef(null)

  React.useEffect(() => {
    const element = canvas.current
    if (!element) return
    const ocean = new Ocean(element)
    ocean.start()
    // Fade in so the first frame does not pop against the settled home.
    const fade = requestAnimationFrame(() => {
      element.style.opacity = OPACITY
    })
    document.fonts?.ready.then(() => ocean.resize())
    return () => {
      cancelAnimationFrame(fade)
      ocean.destroy()
    }
  }, [])

  return React.createElement('canvas', {
    ref: canvas,
    'aria-hidden': 'true',
    'data-ascii-ocean-backdrop': '',
    style: {
      position: 'absolute',
      inset: 0,
      zIndex: -1,
      width: '100%',
      height: '100%',
      display: 'block',
      pointerEvents: 'none',
      opacity: 0,
      transition: 'opacity 1200ms ease-out',
      fontFamily: MONO,
    },
  })
}

/**
 * The hero frame layer: layout-neutral, so the wrapped scroll body stays a
 * direct flex item, with the ocean painted below every Conversation child.
 */
function OceanLayer({ hero, children }) {
  return React.createElement(
    'div',
    { style: { display: 'contents' } },
    hero ? React.createElement(OceanCanvas) : null,
    children,
  )
}

function apply(ctx) {
  ctx.slots.inject('conversation.hero.frame', () => ctx.slots.register({
    name: 'conversation.hero.frame',
    id: 'ascii-ocean-backdrop',
    order: 10,
  }, OceanLayer))
}

window.__ModuleLoader__.load({
  id: PLUGIN_ID,
  factory(require) {
    React = require('react')
    return { inject: ['slots'], apply }
  },
})
