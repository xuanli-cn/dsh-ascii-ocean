# dsh-ascii-ocean-backdrop

[中文](README.zh.md) | English

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin that
runs the living ASCII ocean from [`ascii-sharks`](https://github.com/stackedlol/ascii-sharks)
behind the new-session home screen: four sharks, schooling fish and cyan wakes,
drawn on a canvas that sits **below** the conversation's content.

```
                             ;'
                              %%'
                               .t;.               .oooo
                                S;:S%              %8S8.
                                 ;:tt%t '..        XX%%S
t'                            ''XSSS8SSX%XX8#.    %XSX%
  :;'               ;.''X8%8XX%%S%%S%SStt%tSX8S#X8't%ttt.
```

## What it does

- Registers a layer in the Conversation's `conversation.hero.frame` slot — the
  same seat the shipped home whale uses — and paints a canvas at `z-index: -1`.
  The Conversation root isolates stacking in the hero phase, so the ocean lands
  above its background and **below every control**: nothing is drawn over the
  headline, the composer or a button.
- Simulates the sharks, fish schools and wakes with the upstream
  `ascii-sharks` engine, unchanged; only the frame loop, alpha canvas and theme
  follow live here.
- Follows the light and dark theme with the project's own paper and black
  palettes, redraws at 30 fps, pauses while the tab is hidden, and holds one
  settled still frame when the system asks for reduced motion.
- The school flees the pointer; a click on blank home space splashes the water.
- Shown while the blank home of a standalone Conversation is on screen. An open
  Session keeps DSH's opaque chat surface, so no ocean is painted there.

## Install

From the DSH Web GUI: **Settings → Plugins → Add plugin**, and enter this
repository's address:

```
https://github.com/xuanli-cn/dsh-ascii-ocean
```

From the CLI, in the profile you boot (for example `web`):

```sh
dsh plugin --profile web add github:xuanli-cn/dsh-ascii-ocean
```

The repository ships the built browser artifact (`client.js`), so installing it
needs no build step and no `allowBuilds` permission. To pin a revision, append
the commit: `github:xuanli-cn/dsh-ascii-ocean#<sha>`.

Remove it with `dsh plugin --profile web remove dsh-ascii-ocean-backdrop`, or
disable it in **Settings → Plugins**.

## How it works

| File | Role |
| --- | --- |
| `package.json` | Bundle manifest: `dsh.bundle.patch` plus the `dsh.client` browser artifact. |
| `cordis.patch.yml` | Inserts the plugin row. |
| `index.js` | Host half; the plugin is Client-only, so this only exists for the inventory row. |
| `src/entry.js` | Browser entry: the hero frame layer, canvas, simulation driver. |
| `client.js` | Built artifact loaded by the Web GUI (what users install). |
| `upstream/src/` | Vendored `ascii-sharks` sources, MIT, at upstream commit `fff1af0`. |
| `locale/` | Display metadata (English and Chinese). |
| `icon.svg` | Plugin icon. |

Rebuild the artifact after changing `src/entry.js`:

```sh
npm install
npm run build      # esbuild src/entry.js --bundle --format=iife --target=chrome110 --outfile=client.js
```

The bundle must stay in the module-loader form (`window.__ModuleLoader__.load`
with a factory that receives `require` and returns `{ inject, apply }`).

Tuning lives at the top of `src/entry.js`: `SHARKS`, `FISH`, and `OPACITY`
(`0.42`) set the cast, population and how strongly the art reads behind the
home screen.

## License

MIT. The simulation and ASCII artwork are from
[`ascii-sharks`](https://github.com/stackedlol/ascii-sharks), Copyright (c)
2026 drewdi, MIT — see [`LICENSE`](LICENSE). The plugin code is MIT as well.
