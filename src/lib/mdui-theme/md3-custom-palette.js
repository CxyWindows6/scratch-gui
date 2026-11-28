// Surge Editor — runtime Material You palette generation.
//
// The 8 built-in palettes are precomputed into ./palettes.css at build time (see
// ./check-tokens.mjs). A user-chosen colour cannot be: it is only known at runtime.
// This module produces the same tokens for an arbitrary seed, in the browser, using
// the very same algorithm — @material/material-color-utilities plus the
// surface-container tone ladder that library does not ship (mirrored here from
// mdui/internal/colorScheme.js, exactly as check-tokens.mjs does at build time).
//
// The algorithm living in two places is a real duplication, and it is deliberate: the
// browser cannot import the Node generator (that would pull node:fs into the bundle),
// and the build cannot call this one. What keeps them honest is that both are
// asserted against the same source of truth: check-tokens.mjs check 6 guarantees the
// built-in palettes match palette-seeds.json, and check-cascade.mjs renders a seed
// through THIS module and compares it token by token against palettes.css. A change
// to the tone ladder must be made in both files; this note is repeated there.
//
// Why resolved roles are emitted here too: a custom palette is applied through the
// same html[data-surge-palette] attribute as the built-ins, and it has to outrank the
// scheme mdui's setColorScheme() injects (specificity 0,1,0). Emitting only
// -light/-dark would leave --mdui-color-<role> to be resolved by mdui's own (0,1,0)
// rule, which the injected layer then beats. See ./palettes.css for the full story.

import {CorePalette, Scheme, argbFromHex} from '@material/material-color-utilities';

// The palette id a custom colour is stored under. palettes.css deliberately declares
// no block for it, so the runtime style element below is the only source of its
// tokens — a single writer, matching how the built-ins work.
const CUSTOM_PALETTE_ID = 'custom';

// Id of the style element this module owns. A singleton by design: regenerating
// replaces the previous custom scheme rather than accumulating one element per pick.
const STYLE_ELEMENT_ID = 'surge-custom-palette';

// Mirrors SURFACE_TONES_LIGHT / SURFACE_TONES_DARK in ./check-tokens.mjs. Both files
// carry this table because the browser bundle cannot import the Node generator;
// check-cascade.mjs asserts the two stay in agreement.
const SURFACE_TONES_LIGHT = {
    'surface-dim': 87,
    'surface-bright': 98,
    'surface-container-lowest': 100,
    'surface-container-low': 96,
    'surface-container': 94,
    'surface-container-high': 92,
    'surface-container-highest': 90
};
const SURFACE_TONES_DARK = {
    'surface-dim': 6,
    'surface-bright': 24,
    'surface-container-lowest': 4,
    'surface-container-low': 10,
    'surface-container': 12,
    'surface-container-high': 17,
    'surface-container-highest': 22
};

// Mirrors ROLE_ORDER in ./check-tokens.mjs, which mirrors the passthrough list in
// mdui.css.
const ROLE_ORDER = [
    'primary', 'primary-container', 'on-primary', 'on-primary-container',
    'inverse-primary', 'secondary', 'secondary-container', 'on-secondary',
    'on-secondary-container', 'tertiary', 'tertiary-container', 'on-tertiary',
    'on-tertiary-container', 'surface', 'surface-dim', 'surface-bright',
    'surface-container-lowest', 'surface-container-low', 'surface-container',
    'surface-container-high', 'surface-container-highest', 'surface-variant',
    'on-surface', 'on-surface-variant', 'inverse-surface', 'inverse-on-surface',
    'background', 'on-background', 'error', 'error-container', 'on-error',
    'on-error-container', 'outline', 'outline-variant', 'shadow',
    'surface-tint-color', 'scrim'
];

const kebab = key => key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const components = argb => [(argb >> 16) & 0xff, (argb >> 8) & 0xff, argb & 0xff].join(', ');

/**
 * Is this a colour a scheme can be generated from?
 * @param {string} hex Candidate, e.g. '#3f51b5'.
 * @returns {boolean} True for #rgb and #rrggbb.
 */
const isValidSeedColor = hex => /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(hex || '').trim());

/**
 * Normalize user input to the #rrggbb form the rest of the system stores.
 * @param {string} hex Colour, with or without '#', 3 or 6 digits.
 * @returns {string} Lowercase '#rrggbb', or an empty string when not a colour.
 */
const normalizeSeedColor = hex => {
    const value = String(hex || '')
        .trim()
        .replace(/^#/, '');
    if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return '';
    const full = value.length === 3 ?
        value.split('')
            .map(char => char + char)
            .join('') :
        value;
    return `#${full.toLowerCase()}`;
};

/**
 * Build the light + dark Material You halves for one seed.
 * @param {string} hex Seed colour, e.g. '#3f51b5'.
 * @returns {{light: object, dark: object}} role -> 'R, G, B' components.
 */
const schemeFor = hex => {
    const argb = argbFromHex(normalizeSeedColor(hex));
    const light = Scheme.light(argb).toJSON();
    const dark = Scheme.dark(argb).toJSON();
    const palette = CorePalette.of(argb);
    for (const [role, tone] of Object.entries(SURFACE_TONES_LIGHT)) light[role] = palette.n1.tone(tone);
    for (const [role, tone] of Object.entries(SURFACE_TONES_DARK)) dark[role] = palette.n1.tone(tone);
    light['surface-tint-color'] = light.primary;
    dark['surface-tint-color'] = dark.primary;
    const convert = scheme => Object.fromEntries(
        Object.entries(scheme).map(([role, value]) => [kebab(role), components(value)])
    );
    return {light: convert(light), dark: convert(dark)};
};

/**
 * Emit the CSS for a custom seed, in the same shape as one built-in palette block in
 * ./palettes.css: tone halves under a (0,1,1) selector, then resolved roles under
 * (0,1,1) for light and (0,2,1) for dark, so the dark half wins on specificity
 * without needing !important.
 * @param {string} hex Seed colour.
 * @returns {string} CSS text.
 */
const buildCustomPaletteCss = hex => {
    const {light, dark} = schemeFor(hex);
    const selector = `html[data-surge-palette="${CUSTOM_PALETTE_ID}"]`;
    const tones = ROLE_ORDER
        .map(role => `--mdui-color-${role}-light: ${light[role]};`)
        .concat(ROLE_ORDER.map(role => `--mdui-color-${role}-dark: ${dark[role]};`));
    const resolved = mode => ROLE_ORDER
        .map(role => `--mdui-color-${role}: var(--mdui-color-${role}-${mode});`);
    const block = (head, body, indent) => [
        head,
        ...body.map(declaration => `${indent}${declaration}`),
        '}'
    ].join('\n');
    return [
        `/* Surge Editor — custom palette, generated at runtime from ${normalizeSeedColor(hex)}. */`,
        block(`${selector} {`, tones, '    '),
        block(`${selector} {`, resolved('light'), '    '),
        block(`${selector}.mdui-theme-dark {`, resolved('dark'), '    '),
        '@media (prefers-color-scheme: dark) {',
        block(`    ${selector}.mdui-theme-auto {`, resolved('dark'), '        '),
        '}'
    ].join('\n');
};

/**
 * Install (or replace) the runtime style element for a custom seed.
 * @param {string} hex Seed colour.
 * @returns {boolean} True when the stylesheet was installed.
 */
const installCustomPaletteStyles = hex => {
    if (typeof document === 'undefined' || !isValidSeedColor(hex)) return false;
    let element = document.getElementById(STYLE_ELEMENT_ID);
    if (!element) {
        element = document.createElement('style');
        element.id = STYLE_ELEMENT_ID;
        // Appended last, so it sits after the bundled palettes.css in document order.
        // Precedence does not rely on that (the selectors match the built-ins in
        // specificity); it just keeps devtools readable.
        document.head.appendChild(element);
    }
    element.textContent = buildCustomPaletteCss(hex);
    return true;
};

/** Remove the runtime custom palette stylesheet, if present. */
const removeCustomPaletteStyles = () => {
    if (typeof document === 'undefined') return;
    const element = document.getElementById(STYLE_ELEMENT_ID);
    if (element) element.remove();
};

export {
    CUSTOM_PALETTE_ID,
    STYLE_ELEMENT_ID,
    ROLE_ORDER,
    SURFACE_TONES_LIGHT,
    SURFACE_TONES_DARK,
    buildCustomPaletteCss,
    installCustomPaletteStyles,
    isValidSeedColor,
    normalizeSeedColor,
    removeCustomPaletteStyles,
    schemeFor
};
