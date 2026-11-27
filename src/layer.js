/**
 * The Conversation hero frame layer.
 *
 * Registered into `conversation.hero.frame`, which wraps the Conversation's
 * scroll body and reports whether it shows the blank home. The layer is
 * layout-neutral (`display: contents`), so the wrapped body stays a direct flex
 * item, and the canvas it adds sits at `z-index: -1`: the Conversation root
 * isolates stacking in the hero phase, so the art paints above its background
 * and below every Conversation child. That is the same seat the shipped home
 * whale uses, and it is why nothing here can cover a control.
 *
 * React arrives from the shell's module table through the bundle factory, so
 * the component is created with the runtime rather than imported.
 */
import { MONO, OPACITY } from './config'
import { Ocean } from './ocean'

/** The canvas element and its simulation, mounted only while the home shows. */
function OceanCanvas(React) {
  return function OceanCanvasElement() {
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
}

/**
 * Build the layer component for a React runtime.
 * @param react - the `react` module from the shell's module table.
 * @returns the `conversation.hero.frame` occupant.
 */
export function createOceanLayer(React) {
  const OceanCanvasElement = OceanCanvas(React)

  function OceanLayer({ hero, children }) {
    return React.createElement(
      'div',
      { style: { display: 'contents' } },
      hero ? React.createElement(OceanCanvasElement) : null,
      children,
    )
  }

  return OceanLayer
}
