/**
 * Host half of the ASCII ocean backdrop.
 *
 * The plugin is Client-only: the browser artifact owns the canvas, the
 * simulation and the `shell.overlay` registration. The Host row exists so the
 * bundle has an inventory entry that can be enabled or disabled like any other
 * plugin, and so `./client` ships beside it.
 */
export function apply() {}
