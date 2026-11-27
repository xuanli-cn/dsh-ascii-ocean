/**
 * Browser entry for the ASCII ocean backdrop.
 *
 * This file only speaks the shell's module-loader protocol: it registers the
 * factory under the package name, materialises the hero frame layer with the
 * shell's React, and exports `inject` and `apply` for the Client plugin. The
 * simulation lives in `ocean.js`, the renderer in `renderer.js`, the layer in
 * `layer.js`, and the dials in `config.js`.
 *
 * `dist/client.js` is this graph bundled by `npm run build`; the loader only
 * ever sees that one artifact.
 */
import { PLUGIN_ID, REGISTRATION_ID } from './config'
import { createOceanLayer } from './layer'

/** Set by the factory before the loader calls `apply`. */
let OceanLayer = null

function apply(ctx) {
  ctx.slots.inject('conversation.hero.frame', () => ctx.slots.register({
    name: 'conversation.hero.frame',
    id: REGISTRATION_ID,
    order: 10,
  }, OceanLayer))
}

window.__ModuleLoader__.load({
  id: PLUGIN_ID,
  factory(require) {
    OceanLayer = createOceanLayer(require('react'))
    return { inject: ['slots'], apply }
  },
})
