// Surge Editor — MD3 design-token contract (JavaScript side).
//
// Companion to ./tokens.css. Everything the JS layer needs to speak Material
// Design 3 without hardcoding numbers:
//   SPACE       4dp grid spacing scale
//   SHAPE       corner-radius shape scale
//   ELEVATION   shadow levels 0-5
//   TYPESCALE   15 MD3 text styles
//   MOTION      duration + easing pairs
//   STATE_LAYER state-layer opacities (hover/focus/pressed/dragged)
//   LAYOUT      shell metrics (top app bar height, touch target, icon size)
//   Z_INDEX     stacking order that matches mdui components
//
// Two ways to consume a token:
//   1. CSS  — var(--surge-...) directly in a .css file (preferred in stylesheets)
//   2. JS   — the helpers below (preferred for inline styles / dynamic values)
//
// The same values exist under both surfaces (Z_INDEX and the SURFACE_ROLE aliases
// are JS-only for now — see "Known deviations" in ./README.md);
// ./check-tokens.mjs asserts that this file and tokens.css stay in sync.
//
// Values mirror mdui.css (the canonical MD3 implementation in this project) so
// the app chrome and mdui components can never drift apart. Where mdui deviates
// from the published MD3 spec, the deviation is called out in a comment.

/* ------------------------------------------------------------------ *
 * Spacing — 4dp grid. Named by step, not by pixel value, so the grid
 * can be re-tuned in one place.
 * ------------------------------------------------------------------ */
const SPACE_UNIT = '4px';
const SPACE = Object.freeze({
    none: '0',
    // Numeric steps must stay quoted: SPACE['2'], not SPACE.2.
    1: '4px', //   4dp — icon/label gap inside a chip
    2: '8px', //   8dp — default gap between adjacent controls
    3: '12px', // 12dp — menu item horizontal padding
    4: '16px', // 16dp — default container padding
    5: '24px', // 24dp — section gap
    6: '32px', // 32dp — dialog body padding
    7: '48px', // 48dp — large section gap
    8: '64px' //  64dp — page gutter
});

/* ------------------------------------------------------------------ *
 * Shape — MD3 corner scale.
 * ------------------------------------------------------------------ */
const SHAPE = Object.freeze({
    none: '0',
    extraSmall: '4px',
    small: '8px',
    medium: '12px',
    large: '16px',
    extraLarge: '28px',
    full: '9999px'
});

/* ------------------------------------------------------------------ *
 * Elevation — levels 0-5. The shadow itself comes from mdui so the
 * shadow colour follows the active palette (--mdui-color-shadow).
 * ------------------------------------------------------------------ */
const ELEVATION = Object.freeze({
    level0: 'var(--surge-elevation-level0)',
    level1: 'var(--surge-elevation-level1)',
    level2: 'var(--surge-elevation-level2)',
    level3: 'var(--surge-elevation-level3)',
    level4: 'var(--surge-elevation-level4)',
    level5: 'var(--surge-elevation-level5)'
});

/* ------------------------------------------------------------------ *
 * Typescale — 15 MD3 styles, resolved to px (root font-size 16px, the
 * same assumption scratch-gui rem math already makes).
 * ------------------------------------------------------------------ */
const TYPESCALE = Object.freeze({
    display: Object.freeze({
        large: Object.freeze({size: '57px', lineHeight: '64px', tracking: '0px', weight: 400}),
        medium: Object.freeze({size: '45px', lineHeight: '52px', tracking: '0px', weight: 400}),
        small: Object.freeze({size: '36px', lineHeight: '44px', tracking: '0px', weight: 400})
    }),
    headline: Object.freeze({
        large: Object.freeze({size: '32px', lineHeight: '40px', tracking: '0px', weight: 400}),
        medium: Object.freeze({size: '28px', lineHeight: '36px', tracking: '0px', weight: 400}),
        small: Object.freeze({size: '24px', lineHeight: '32px', tracking: '0px', weight: 400})
    }),
    title: Object.freeze({
        large: Object.freeze({size: '22px', lineHeight: '28px', tracking: '0px', weight: 400}),
        medium: Object.freeze({size: '16px', lineHeight: '24px', tracking: '0.15px', weight: 500}),
        small: Object.freeze({size: '14px', lineHeight: '20px', tracking: '0.1px', weight: 500})
    }),
    label: Object.freeze({
        large: Object.freeze({size: '14px', lineHeight: '20px', tracking: '0.1px', weight: 500}),
        medium: Object.freeze({size: '12px', lineHeight: '16px', tracking: '0.5px', weight: 500}),
        // mdui.css declares 0.375rem (6px) for label-small line-height, which is
        // below the MD3 spec (16px). tokens.css overrides only this one token
        // with the spec value; keep the two in sync.
        small: Object.freeze({size: '11px', lineHeight: '16px', tracking: '0.5px', weight: 500})
    }),
    body: Object.freeze({
        large: Object.freeze({size: '16px', lineHeight: '24px', tracking: '0.15px', weight: 400}),
        medium: Object.freeze({size: '14px', lineHeight: '20px', tracking: '0.25px', weight: 400}),
        small: Object.freeze({size: '12px', lineHeight: '16px', tracking: '0.4px', weight: 400})
    })
});

/* ------------------------------------------------------------------ *
 * Motion — MD3 duration / easing pairs.
 * ------------------------------------------------------------------ */
const MOTION = Object.freeze({
    duration: Object.freeze({
        short1: '50ms',
        short2: '100ms',
        short3: '150ms',
        short4: '200ms',
        medium1: '250ms',
        medium2: '300ms',
        medium3: '350ms',
        medium4: '400ms',
        long1: '450ms',
        long2: '500ms',
        long3: '550ms',
        long4: '600ms',
        extraLong1: '700ms',
        extraLong2: '800ms',
        extraLong3: '900ms',
        extraLong4: '1000ms'
    }),
    easing: Object.freeze({
        linear: 'cubic-bezier(0, 0, 1, 1)',
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        standardAccelerate: 'cubic-bezier(0.3, 0, 1, 1)',
        standardDecelerate: 'cubic-bezier(0, 0, 0, 1)',
        // mdui aliases emphasized to standard (it predates the MD3 emphasized
        // curve set); tokens.css keeps the same alias so both stay identical.
        emphasized: 'var(--surge-motion-easing-standard)',
        emphasizedAccelerate: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
        emphasizedDecelerate: 'cubic-bezier(0.05, 0.7, 0.1, 1)'
    })
});

/* ------------------------------------------------------------------ *
 * State layers — overlay opacity per interaction state.
 * ------------------------------------------------------------------ */
const STATE_LAYER = Object.freeze({
    hover: 'var(--surge-state-layer-hover)',
    focus: 'var(--surge-state-layer-focus)',
    pressed: 'var(--surge-state-layer-pressed)',
    dragged: 'var(--surge-state-layer-dragged)'
});

/* ------------------------------------------------------------------ *
 * Layout — shell metrics.
 * ------------------------------------------------------------------ */
const LAYOUT = Object.freeze({
    // MD3 top app bar: 64dp.
    topAppBarHeight: '64px',
    // The Surge shell menu bar IS the top app bar, so it shares the metric.
    menuBarHeight: 'var(--surge-top-app-bar-height)',
    // MD3 minimum touch target.
    touchTargetMin: '48px',
    // Material Symbols default optical size.
    iconSize: '24px',
    // MD3 top app bar horizontal padding is 4dp (leading/trailing icon buttons
    // bring the visual alignment to 16dp).
    topAppBarPadding: '4px',
    // How far a control's invisible hit area reaches past its visual box per side,
    // to satisfy touchTargetMin from mdui's 40dp (2.5rem) control height.
    hitAreaInset: 'calc((var(--surge-touch-target-min) - 2.5rem) / 2)'
});

/* ------------------------------------------------------------------ *
 * Z-index — mirrors mdui component defaults so app-owned chrome can be
 * slotted between them instead of guessing.
 * ------------------------------------------------------------------ */
const Z_INDEX = Object.freeze({
    topAppBar: 2000,
    bottomAppBar: 2000,
    navigationBar: 2000,
    navigationDrawer: 2200,
    dialog: 2300,
    snackbar: 2400,
    tooltip: 2500
});

/* ------------------------------------------------------------------ *
 * Colour roles — the MD3 role names every palette exposes. Exported so
 * callers iterate/validate instead of hardcoding strings.
 * ------------------------------------------------------------------ */
const COLOR_ROLES = Object.freeze([
    'primary',
    'primary-container',
    'on-primary',
    'on-primary-container',
    'inverse-primary',
    'secondary',
    'secondary-container',
    'on-secondary',
    'on-secondary-container',
    'tertiary',
    'tertiary-container',
    'on-tertiary',
    'on-tertiary-container',
    'surface',
    'surface-dim',
    'surface-bright',
    'surface-container-lowest',
    'surface-container-low',
    'surface-container',
    'surface-container-high',
    'surface-container-highest',
    'surface-variant',
    'on-surface',
    'on-surface-variant',
    'inverse-surface',
    'inverse-on-surface',
    'background',
    'on-background',
    'error',
    'error-container',
    'on-error',
    'on-error-container',
    'outline',
    'outline-variant',
    'shadow',
    'surface-tint-color',
    'scrim'
]);

/* ------------------------------------------------------------------ *
 * Surface role ladder — the single answer to "which surface do I paint
 * this container with?". Consume as color(SURFACE_ROLE.chrome).
 * ------------------------------------------------------------------ */
const SURFACE_ROLE = Object.freeze({
    // Page background, stage surround.
    page: 'surface',
    // Persistent shell chrome: menu bar / top app bar, panel headers, tab strip.
    chrome: 'surface-container',
    // Side panels, inspector background, asset lists.
    panel: 'surface-container-low',
    // Menus, popovers, dropdown surfaces (+ elevation level2).
    menu: 'surface-container',
    // Dialogs, modal sheets (+ elevation level3).
    dialog: 'surface-container-high',
    // Hover/pressed rows inside a panel.
    rowHover: 'surface-container-high',
    // Raised cards / selected rows.
    card: 'surface-container-highest',
    // Primary text drawn on `page`.
    onPage: 'on-surface',
    // Secondary text on any surface.
    onSurfaceVariant: 'on-surface-variant',
    // Dividers and container borders.
    divider: 'outline-variant',
    // Primary text on `chrome` / `menu`.
    onChrome: 'on-surface'
});

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

/**
 * Build a var() reference to a Surge contract token.
 * @param {string} name Token name without the leading dashes, e.g. 'space-2'.
 * @param {string} [fallback] Value used when the token is undefined.
 * @returns {string} CSS var() expression.
 */
const cssVar = (name, fallback) => (
    typeof fallback === 'undefined' ?
        `var(--surge-${name})` :
        `var(--surge-${name}, ${fallback})`
);

/**
 * Build a full CSS colour from a palette role.
 * --surge-color-* tokens hold bare "R, G, B" components (same convention as
 * mdui), so they must always be wrapped in rgb()/rgba().
 * @param {string} role MD3 colour role, e.g. 'primary'.
 * @param {number} [alpha] Optional alpha channel, 0..1.
 * @returns {string} e.g. 'rgb(var(--surge-color-primary))'.
 */
const color = (role, alpha) => (
    typeof alpha === 'number' ?
        `rgba(var(--surge-color-${role}), ${alpha})` :
        `rgb(var(--surge-color-${role}))`
);

/**
 * Build a state-layer overlay colour: the MD3 interaction tint used for hover,
 * focus and pressed states of app-owned controls.
 * Pair it with an `::after` overlay or a background-image gradient:
 *     backgroundImage: `linear-gradient(${stateLayer('hover')}, ${stateLayer('hover')})`
 * @param {'hover'|'focus'|'pressed'|'dragged'} state Interaction state.
 * @param {string} [role] Content colour role the tint is derived from.
 * @returns {string} rgba() colour.
 */
const stateLayer = (state, role = 'on-surface') =>
    `rgba(var(--surge-color-${role}), ${STATE_LAYER[state]})`;

/**
 * Build an inline style object for an MD3 text style.
 * @param {string} group display|headline|title|label|body
 * @param {string} size large|medium|small
 * @returns {object} React style object.
 */
const typescale = (group, size) => {
    const t = TYPESCALE[group][size];
    return {
        fontSize: t.size,
        lineHeight: t.lineHeight,
        letterSpacing: t.tracking,
        fontWeight: t.weight
    };
};

/**
 * Build an inline style object for a single-property transition.
 * @param {string} durationKey Key of MOTION.duration, e.g. 'short2'.
 * @param {string} [easingKey] Key of MOTION.easing, defaults to 'standard'.
 * @param {string} [property] Transitioned property, defaults to 'all'.
 * @returns {object} React style object.
 */
const motion = (durationKey, easingKey = 'standard', property = 'all') => ({
    transition: `${property} ${MOTION.duration[durationKey]} ${MOTION.easing[easingKey]}`
});

export {
    SPACE,
    SPACE_UNIT,
    SHAPE,
    ELEVATION,
    TYPESCALE,
    MOTION,
    STATE_LAYER,
    LAYOUT,
    Z_INDEX,
    COLOR_ROLES,
    SURFACE_ROLE,
    cssVar,
    color,
    stateLayer,
    typescale,
    motion
};
