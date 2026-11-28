# Surge Editor — MD3 token contract

Everything the shell needs to look like Material Design 3 lives in this folder.
This document is the contract: what exists, what owns what, and how to change it
without breaking the other two implementers.

## Files

| File | Kind | Purpose |
| --- | --- | --- |
| `tokens.css` | hand-written | The contract. Defines every `--surge-*` variable. |
| `md3-tokens.js` | hand-written | The same values as JS objects + helpers, for inline styles. |
| `palettes.css` | **generated** | 8 Material You colour schemes, one CSS block each. |
| `md3-palettes.js` | hand-written | The palette registry (`PALETTE_SEEDS`) + the `custom` sentinel. |
| `md3-theme-sync.js` | hand-written | The mdui <-> scratch-gui theme bridge. |
| `check-tokens.mjs` | hand-written | Generator **and** the orchestrator: runs the seven contract assertions plus `check-cascade.mjs` and `check-a11y.mjs`. |
| `check-cascade.mjs` | hand-written | Resolves the real CSS cascade for 21 palette x mode scenarios. No browser needed. |
| `check-a11y.mjs` | hand-written | Asserts the 48dp hit-area arithmetic and the reduced-motion collapse. |
| `palette-seeds.json` | hand-written | The seed data, shared by the browser bundle and every checker. |
| `index.js` | hand-written | Lifecycle: apply palette, apply mode, install the bridge. |
| `overrides.css` | hand-written | Page-level conflict resolution + the inventory of them. |

`--surge-*` is the app-facing API. `--mdui-*` belongs to the mdui library. Never
hardcode a px value, duration or colour in a component when a token exists.

## Load order

`src/lib/mdui-bootstrap.js` imports, in this order:

```
mdui/mdui.css            library tokens + component base styles
./mdui-theme/tokens.css  the --surge-* contract (forwards to --mdui-*)
./mdui-theme/palettes.css  the --mdui-color-* values per palette
```

`overrides.css` is imported separately, after the bootstrap, by
`src/components/gui/gui.jsx`.

## How colour works

Two orthogonal axes:

1. **Palette** (which hue family) — one attribute on `<html>`:

   ```html
   <html data-surge-palette="orange">
   ```

   Valid ids: `orange` (default, the brand seed), `red`, `purple`, `blue`, `gray`,
   `rainbow`, `lagoon`, `fern`, plus `custom`.

2. **Mode** (light or dark) — owned by mdui, which maintains
   `<html class="mdui-theme-light|dark|auto">`. `auto` follows the system
   preference through a media query inside the CSS, so no JS is involved.

Both halves (light **and** dark) of all 8 palettes are declared in `palettes.css`,
so every palette x mode combination is valid. There is no such thing as "this
palette has no dark mode".

### Why the palette is an attribute and not `setColorScheme()`

The project originally generated the scheme at runtime with mdui's
`setColorScheme()`. That produced a flash of the stock Material purple before JS
ran, could not be verified without a browser, and injected rules at the lowest
possible specificity. Generating the schemes ahead of time instead means:

- the first paint is already the brand colour;
- the colours are reviewable in the diff;
- switching a palette is one attribute write, with no style element churn.

`setColorScheme()` is still called from `src/lib/themes/guiHelpers.js` — that is
the legacy accent path, and `adoptAppliedScheme()` reads it back. See below.

## Precedence

Highest wins:

| # | Rule | Specificity |
| --- | --- | --- |
| 1 | `html[data-surge-palette="<id>"]` (`palettes.css`) | (0,1,1) |
| 2 | `html:root:not([data-surge-palette])` (`palettes.css`) | (0,2,1) |
| 3 | `.mdui-custom-color-scheme-*` injected by `setColorScheme()` | (0,1,0) |
| 4 | mdui's `:root` defaults (`mdui.css`) | (0,1,0) |

So a Surge palette always wins, regardless of which stylesheet webpack emits
first. `data-surge-palette="custom"` matches neither Surge rule on purpose: it
hands colour control back to `setColorScheme()` for accents that have no generated
palette of their own.

## Changing the brand colour — the one-seed path

1. Edit `SEEDS` in `check-tokens.mjs`. That array is the only place a brand colour
   is written down.
2. Regenerate:

   ```
   cd scratch-gui
   node src/lib/mdui-theme/check-tokens.mjs --write
   ```

3. Verify:

   ```
   node src/lib/mdui-theme/check-tokens.mjs
   ```

Every `--mdui-color-*` in `palettes.css` is recomputed, and therefore every
`--surge-color-*` consumer, every mdui component, every legacy `--ui-*` variable
that `guiHelpers.js` derives from the tokens, and `<meta name="theme-color">`.

The first six seeds deliberately repeat the hex values of `ACCENT_SEED_COLORS` in
`src/lib/themes/index.js` verbatim. That is what makes the legacy accent picker and
the Material You palette the same choice rather than two competing ones. If you
change a hex in one place, change it in the other.

## What the checker asserts

`node src/lib/mdui-theme/check-tokens.mjs` runs five checks and exits non-zero
listing **every** problem it found:

1. **palettes** — `palettes.css` is byte-for-byte what `SEEDS` generates, and
   declares all 37 roles in both modes for every palette.
2. **contract** — `md3-tokens.js` and `tokens.css` declare identical values.
   Tokens that delegate through `var()` (elevation, state layers, emphasized) must
   stay delegated, so JS can never hardcode a shadow.
3. **mdui-tokens** — every `--mdui-*` referenced by `tokens.css` actually exists in
   `node_modules/mdui/mdui.css`. Catches typos instead of silently resolving to
   nothing in the browser.
4. **consumers** — every `var(--surge-*)` used anywhere under `src/` is defined by
   `tokens.css`. Catches a component inventing a token name.
5. **stylesheets** — `overrides.css` and `tokens.css` are structurally intact:
   balanced braces, exactly one `@font-face` per Material Symbols family, and the
   contract notes still present. `overrides.css` is the only hand-written,
   hand-appended file here, and a duplicated `@font-face` is the easiest mistake
   to make in it — this check caught exactly that during development.
7. **cascade** (via `check-cascade.mjs`) — resolves the actual cascade for 21
   scenarios against a stand-in for the scheme `setColorScheme()` injects, and
   asserts the Surge palette wins every one of them. This is the only check that
   can catch "the right value lost the cascade", which is how the brand-colour bug
   reached the screen. It models specificity and document order, follows `var()`
   chains including fallbacks, and **refuses to guess**: `!important` or an
   unmodelled media query is reported as an error rather than silently resolved.
8. **a11y** (via `check-a11y.mjs`) — the 48dp hit-area arithmetic and the
   reduced-motion collapse, both re-derived from source rather than assumed.

Run it after touching anything in this folder or any `--surge-*` consumer. It needs
only `node` — no browser, no dev server.

## The mdui <-> legacy bridge

The scratch-gui theme system (`src/lib/themes/`) is not dead: addons and the
remaining chrome read `--ui-*`, which `guiHelpers.applyGuiColors()` derives from
the mdui tokens. `md3-theme-sync.js` is what keeps the two from disagreeing.

**mdui -> legacy**

- A `MutationObserver` on `<html>` sees mdui change the `mdui-theme-*` class (its
  own system-preference listener does this in `auto` mode).
- The mode is mirrored to `<html data-gui="light|dark">`, to the legacy
  `--color-scheme` / `--stage-color-scheme` variables, and published as the
  `surge-theme-changed` event.
- `src/containers/tw-theme-manager-hoc.jsx` listens for that event and re-runs
  `applyGuiColors()`, which re-derives every `--ui-*` variable from the new tokens.

**legacy -> mdui**

- `applyGuiColors()` calls `setColorScheme(accent)`; the observer notices the new
  `.mdui-custom-color-scheme-<argb>-<n>` class, reads the decimal ARGB out of the
  injected `<style>` element id, and points `data-surge-palette` at the equivalent
  generated palette. Cost of not doing this: the accent menu and the palette would
  be two independent colour systems for one choice.
- `setSurgePalette(id)` persists the equivalent accent under the `tw:theme` key
  that `themePersistance.js` owns, so a palette chosen in the new UI survives a
  reload and shows up in the old accent menu too.

### Indirect dependency to be aware of

This folder does **not** import `src/lib/themes/guiHelpers.js`, and
`guiHelpers.js` does not import this folder (only `../mdui-theme` for
`syncThemeColorMeta`). The bridge works through three seams instead of an
import, which is what keeps the module graph acyclic:

1. `guiHelpers.applyGuiColors()` calls `setColorScheme(accent)` — this folder
   never calls it, it only reads the result back (`adoptAppliedScheme()`).
2. This folder publishes `surge-theme-changed` — it never calls
   `applyGuiColors()` itself; `tw-theme-manager-hoc.jsx` does.
3. `syncThemeColorMeta()` lives here and is imported by `guiHelpers.js`, so the
   `<meta name="theme-color">` tag has exactly one writer.

Consequence: if `setColorScheme()` is ever removed from `guiHelpers.js`, the
legacy accent stops driving the palette. `lagoon` and `fern` would keep working
(they are set directly through the attribute), but picking, say, the blue accent
would no longer move the Material You palette. Removing that call is a
deliberate step, not a cleanup.

**Loop guard.** The accent write is only mirrored when the palette has an accent
counterpart. Palettes such as Lagoon and Fern map to `CUSTOM_PALETTE_ID`, whose
absence of a generated scheme is what stops `setColorScheme()` from overriding
them. Re-entrant observer work is additionally suppressed by comparing a
`mode|palette` signature before publishing.

**Storage keys.**

| Key | Values | Owner |
| --- | --- | --- |
| `surge:mdui-theme` | `light` / `dark` / `auto` | this folder (unchanged) |
| `surge:mdui-palette` | a palette id, or absent when it follows the accent | this folder |
| `tw:theme` | `{accent, blocks}` | `src/lib/themes/themePersistance.js` |

## JavaScript usage

```js
import {ELEVATION, SPACE, SHAPE, SURFACE_ROLE, color, motion, stateLayer, typescale} from '../lib/mdui-theme/md3-tokens';
import {setSurgePalettePreference} from '../lib/mdui-theme';

const style = {
    background: color(SURFACE_ROLE.chrome),
    color: color(SURFACE_ROLE.onChrome),
    borderRadius: SHAPE.medium,
    padding: `${SPACE[4]} ${SPACE[6]}`,
    boxShadow: ELEVATION.level2, // via the ELEVATION export
    ...typescale('title', 'large'),
    ...motion('short2')
};
```

## The brand-colour bug (why checks 6 and 7 exist)

Shipped once, caught by screenshot rather than by a test. Worth reading before
simplifying any of this.

The runtime palette registry (`md3-palettes.js`) and the generator
(`check-tokens.mjs`) each kept their **own** seed list. They drifted — 4 ids using
`surge` against 8 ids using `orange` — so the browser's `DEFAULT_PALETTE_ID` was
`'surge'`, an id with no block in `palettes.css`. Nothing threw. The attribute was
set to a value no rule matched, every `--mdui-color-*` fell through to mdui's stock
scheme, and because `setColorScheme()` was also running for the legacy default
accent, the editor painted itself coral red on every profile including a fresh one.

Two independent faults had to line up:

1. **Divergent seed data.** Fixed by `palette-seeds.json`, imported by the browser
   and read by the checker. Check 6 fails on any divergence.
2. **A cascade tie.** `palettes.css` only declared `-light`/`-dark`, leaving
   `--mdui-color-<role>` to be resolved by mdui's own `(0,1,0)` rule — which
   `setColorScheme()`'s injected `<style>`, also `(0,1,0)` but later in the
   document, then overrode. Fixed by emitting the resolved roles explicitly under
   `(0,1,1)` / `(0,2,1)` selectors. Check 7 asserts the shape.

Check 7 also pins a third trap that the first fix introduced: `.mdui-theme-auto`
must appear **only** inside a `@media (prefers-color-scheme: dark)` block. Outside
one it is a `(0,2,1)` rule that outranks the light half and forces dark mode on
every system. Auto is the default mode, so this would have broken dark for real.

## Known deviations from the MD3 spec

Recorded rather than silently "fixed", so the next reader knows they are
deliberate. Each is also documented at its definition site.

1. `--mdui-typescale-label-small-line-height` — mdui declares `0.375rem` (6px),
   below MD3's 16px, so the style clips. `tokens.css` overrides that single token.
2. `--mdui-motion-easing-emphasized` — mdui aliases it to `standard`; tokens.css
   keeps the same alias so the two cannot disagree.
3. `--mdui-shape-corner-*` — mdui uses `rem` (so they follow the root font size),
   the contract uses `px` (matching the fixed 16px root). Same rendered values.
4. **Deferred spec debt — not fixed this round, tracked here on purpose.**
   - `border-radius` is hardcoded in 30+ places around `src/` and `--mdui-shape-corner*`
     has zero consumers outside this folder. Converge onto the `--surge-shape-corner-*`
     aliases incrementally, per component, as each is touched — do not schedule a
     global find-and-replace, because several of those values are intentionally not
     on the MD3 scale (the stage chrome and the paint editor round differently).
   - `--surge-z-*` (mirrored from mdui) coexists with the older `src/css/z-index.css`
     scale (menu-bar 510, modal 511, context-menu 10000). The two answer different
     questions (mdui overlays vs app chrome) and were deliberately not merged this
     round; merging them is a real change to stacking behaviour and needs its own
     verification pass.
   - `Z_INDEX` and the `SURFACE_ROLE` aliases in `md3-tokens.js` have no consumers
     yet. They are the JS mirror of tokens that the shell work is expected to adopt;
     kept so the two surfaces stay 1:1. `LAYOUT.touchTargetMin` and
     `LAYOUT.hitAreaInset` are consumed by `src/lib/mdui/hit-area.css`.

## Accessibility

Two MD3 requirements that the stock components do not meet, both handled here
rather than per component.

**48dp hit areas.** mdui renders `mdui-button` and `mdui-button-icon` 40dp tall
(`height: 2.5rem`) — the MD3 spec for the *visual* container, but below the 48dp
*interactive* minimum. `src/lib/mdui/hit-area.css` gives each a transparent
`::before` inset past the visual box, so nothing moves and nothing grows:

```
--surge-hit-area-inset: calc((var(--surge-touch-target-min) - 2.5rem) / 2)   /* 4px */
```

Text buttons only extend vertically, because extending a wide button horizontally
would overlap its neighbours in a dialog action row. Disabled controls keep their
original target so they cannot absorb a click meant for a neighbour. The wrappers
opt in through `mapClassName` in `make-component.jsx`; `check-a11y.mjs` fails if
either wrapper stops doing so.

**Reduced motion.** `prefers-reduced-motion: reduce` collapses every
`--surge-motion-duration-*` to `0.01ms` and flattens every easing to `linear`,
plus the same for mdui's own `--mdui-motion-duration-*` tokens, which mdui
components read directly. A universal `!important` rule catches transitions
declared by CSS Modules and shadow DOM that the token collapse cannot reach — one
of the few justified uses of `!important` here, since it implements a user
preference rather than a design choice. Progress indicators are explicitly
exempted: a frozen spinner reads as a hung application, which is worse than the
motion it avoids.
5. `--surge-radius-menu` is `extra-small` (4px, mdui's default) while
   `--surge-radius-menu-md3` is `small` (8px, the MD3 spec). The MD3 value is the
   one to design against; the other exists so the current look is nameable.

## Adding a token

1. Add it to `tokens.css` (and to `md3-tokens.js` if the JS layer needs it).
2. If it has a JS counterpart, add the comparison to `checkContract()` in
   `check-tokens.mjs`, otherwise the checker cannot catch drift.
3. If it forwards to a `--mdui-*` token, re-run the checker: check 3 will tell you
   immediately if the token name does not exist.

## Adding a palette

1. Append an entry to `SEEDS` in `check-tokens.mjs`.
2. If the seed has a legacy accent counterpart, make sure the hex matches
   `ACCENT_SEED_COLORS`; if it does not, it is a palette-only option and will map
   to `custom`.
3. Mirror the entry into `md3-palettes.js` so the JS registry and the generated CSS
   agree (`check-tokens.mjs` does not read `md3-palettes.js` — keep them in step by
   hand, or the picker will offer an id that has no CSS).
4. `node src/lib/mdui-theme/check-tokens.mjs --write`.
