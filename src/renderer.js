/**
 * A renderer for a transparent stage.
 *
 * The upstream renderer asks for a black stage (`alpha: false`) and repaints
 * that stage every frame, because a hero scene is its own page. A backdrop
 * needs the opposite: the context is created with alpha before the base
 * constructor can claim it (a canvas only honours the first `getContext`
 * options), the frame is cleared instead of filled, and the base stage bitmap
 * stays fully transparent so the Harness surface shows through.
 */
import { AsciiRenderer } from '../upstream/src/index'

export class BackdropRenderer extends AsciiRenderer {
  constructor(canvas) {
    canvas.getContext('2d', { alpha: true })
    super(canvas)
  }

  /** The base stage bitmap instead of the opaque stage. */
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
