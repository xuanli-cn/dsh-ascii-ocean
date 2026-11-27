/**
 * The simulation driver for one canvas.
 *
 * Owns the fixed-timestep loop, resize and device-pixel handling, theme
 * follow, pointer input, pausing in a hidden tab, and the single settled frame
 * used when the reader asks for reduced motion. Upstream owns the world and
 * the glyph rasterisation; this file owns only the frame plumbing.
 */
import { World } from '../upstream/src/index'
import { FISH, INTERACTIVE, MAX_STEPS, MIN_FRAME_MS, MONO, SHARKS, STEP } from './config'
import { BackdropRenderer } from './renderer'

/** The Harness theme is projected as `html { color-scheme }`; follow it. */
function prefersDark() {
  const scheme = getComputedStyle(document.documentElement).colorScheme || ''
  const dark = scheme.includes('dark')
  const light = scheme.includes('light')
  if (dark !== light) return dark
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export class Ocean {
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
    // The theme can change without a media-query event (an in-app switch).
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
