/**
 * Tunables for the backdrop.
 *
 * `PLUGIN_ID` must equal `name` in package.json: the module loader keys the
 * browser factory by it, and `apply` is exported from the same bundle.
 * Everything else is a dial the maintainer can turn without touching logic.
 */

export const PLUGIN_ID = 'dsh-ascii-ocean-backdrop'

/** Cell key of the hero frame layer; a fresh id adds a layer beside pixel-whale. */
export const REGISTRATION_ID = 'ascii-ocean-backdrop'

/** A small cast: two classic sharks plus one of each silhouette extreme. */
export const SHARKS = [
  { kind: 'classic', size: 1 },
  { kind: 'hammerhead', size: 0.8 },
  { kind: 'classic', size: 0.64 },
  { kind: 'whale', size: 0.92 },
]

/** Fish population. Enough to school, few enough to keep the hero calm. */
export const FISH = 110

/** Fixed simulation step; several steps may run per drawn frame. */
export const STEP = 1 / 60
export const MAX_STEPS = 3

/** The sim runs at 60 Hz; the backdrop redraws at 30 Hz to stay a background. */
export const MIN_FRAME_MS = 1000 / 30

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

/** Behind the hero copy, so the art can carry some presence without competing. */
export const OPACITY = '0.42'

/** Controls own their clicks; only blank home space splashes the water. */
export const INTERACTIVE = 'button, a, input, textarea, select, label, [contenteditable], [role="button"], [role="dialog"], [role="menu"], [role="listbox"], [data-composer-card]'
