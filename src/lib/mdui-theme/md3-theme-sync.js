// Surge Editor — the bridge between mdui (Material Design 3) and the legacy
// scratch-gui theme system.
//
// Before this module the two systems ran in parallel and could silently disagree:
// a theme change only took effect if applyGuiColors() happened to re-run, and
// nothing kept <html data-gui> in step with the mdui mode class. This module is
// the single place that reconciles them, in both directions.
//
// Direction A — mdui -> legacy (the normal one):
//   a1. applySurgePalette(id) writes <html data-surge-palette="id">. That one
//       attribute switches the whole Material You scheme, because every palette
//       in ./palettes.css is keyed on it.
//   a2. applyGuiColors() (src/lib/themes/guiHelpers.js) calls setColorScheme(),
//       which appends a <style id="mdui-custom-color-scheme-<argb>-<n>"> and adds
//       the matching class to <html>. The MutationObserver installed by
//       initSurgeTheme() sees that class change and calls adoptAppliedScheme(),
//       which reads the argb out of the style element id and points
//       data-surge-palette at the equivalent generated palette.
//       Cost of not doing this: the legacy accent picker and the Material You
//       palette would be two independent colour systems for the same choice.
//   a3. The same observer mirrors the light/dark mode into <html data-gui> and
//       the legacy mode variables, then publishes `surge-theme-changed`, which is
//       what makes containers/tw-theme-manager-hoc.jsx re-run applyGuiColors()
//       and re-derive every --ui-* variable from the new tokens.
//   a4. <meta name="theme-color"> follows through syncThemeColorMeta().
//
// Direction B — legacy -> mdui:
//   b1. The palette id and the legacy accent id are the same concept. Both are
//       keyed on the seed colour, which is why PALETTE_SEEDS in ./md3-palettes.js
//       repeats the hex values of ACCENT_SEED_COLORS in src/lib/themes/index.js
//       verbatim (the checker enforces that they stay identical).
//   b2. setSurgePalette(id) therefore also persists the equivalent accent under
//       the `tw:theme` key that src/lib/themes/themePersistance.js owns, so a
//       palette chosen in the new UI survives a reload and shows up in the old
//       accent menu as well.
//   b3. Palettes with no legacy accent counterpart (Lagoon, Fern) map to
//       CUSTOM_PALETTE_ID, which deliberately has no CSS block, so a legacy
//       setColorScheme() call for an unrelated accent is never overridden.
//
// Sequencing rule: an accent write is remembered in a snapshot taken *before* it
// happens. Without that, palette -> accent -> palette would ping-pong forever.
//
// See ./README.md (same directory) for the contract as a whole.

import {ACCENT_SEED_COLORS} from '../themes';
import {
    installCustomPaletteStyles,
    isValidSeedColor,
    normalizeSeedColor,
    removeCustomPaletteStyles
} from './md3-custom-palette';
import {
    CUSTOM_PALETTE_ID,
    DEFAULT_PALETTE_ID,
    PALETTE_IDS,
    PALETTE_SEEDS,
    resolvePaletteId
} from './md3-palettes';

// The localStorage key owned by src/lib/themes/themePersistance.js. Declared here
// rather than imported so this module never has to import that file.
const THEME_STORAGE_KEY = 'tw:theme';

// Legacy CSS variables that carry the light/dark decision for code that cannot
// read an mdui token: src/lib/themes/global-styles.css reads --color-scheme. The
// stage pins itself to light in src/components/stage/stage.css, which the shell
// work overrides through --stage-color-scheme.
const LEGACY_MODE_VARIABLES = [
    '--color-scheme',
    '--stage-color-scheme'
];

// mdui names the injected scheme class/style after the *decimal* ARGB of the seed
// (see internal/colorScheme.js: `prefix + `${source}-${themeIndex++}`), and the
// same number is the trailing segment of the <style> element id. Parsing it back
// is how the legacy accent choice is recognised without importing redux.
const SCHEME_STYLE_PREFIX = 'mdui-custom-color-scheme-';

/**
 * Parse a #rrggbb / #rgb colour into the packed ARGB integer the way
 * @material/material-color-utilities does. Implemented locally so this module
 * adds no runtime dependency to the browser bundle.
 * @param {string} hex Colour, e.g. '#ff6b35'.
 * @returns {number} Packed ARGB value, or NaN when the input is not a colour.
 */
const argbFromHex = hex => {
    const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!match) return NaN;
    const digits = match[1].length === 3 ?
        match[1].split('')
            .map(char => char + char)
            .join('') :
        match[1];
    return (0xff000000 | parseInt(digits, 16)) >>> 0;
};

/**
 * Read the seed ARGB of the scheme mdui currently has injected, if any.
 * @returns {number|null} Packed ARGB, or null when no custom scheme is applied.
 */
const readAppliedSchemeArgb = () => {
    if (typeof document === 'undefined') return null;
    const style = document.head &&
        document.head.querySelector(`style[id^="${SCHEME_STYLE_PREFIX}"]`);
    if (!style) return null;
    // id = mdui-custom-color-scheme-<argb>-<index>
    const segments = style.id.slice(SCHEME_STYLE_PREFIX.length).split('-');
    const argb = Number(segments[segments.length - 2]);
    return Number.isFinite(argb) ? argb : null;
};

/**
 * Translate the scheme mdui has applied into the equivalent Surge palette id.
 * @returns {string} A palette id, or CUSTOM_PALETTE_ID when the applied seed has
 *     no generated palette (for example a custom colour passed to
 *     initSurgeTheme()).
 */
const paletteFromAppliedScheme = () => {
    const argb = readAppliedSchemeArgb();
    if (argb === null) return null;
    const match = PALETTE_SEEDS.find(entry => argbFromHex(entry.seed) === argb);
    return match ? match.id : CUSTOM_PALETTE_ID;
};

/**
 * @returns {boolean} Whether the resolved mdui mode is dark right now. Mirrors
 *     Theme#isDark() in src/lib/themes/index.js so both always agree.
 */
const resolveIsDark = () => {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement;
    if (root.classList.contains('mdui-theme-dark')) return true;
    if (root.classList.contains('mdui-theme-light')) return false;
    return typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
};

// localStorage key for the user's own colour. Distinct from the palette-id key so
// switching to a built-in and back restores the colour the user last picked instead
// of discarding it.
const CUSTOM_SEED_STORAGE_KEY = 'surge:mdui-custom-color';

/**
 * @returns {string} The stored user colour as '#rrggbb', or '' when none is set.
 */
const getCustomSeedColor = () => {
    try {
        const stored = localStorage.getItem(CUSTOM_SEED_STORAGE_KEY);
        return isValidSeedColor(stored) ? normalizeSeedColor(stored) : '';
    } catch (e) {
        return '';
    }
};

/**
 * Persist the user's own colour. Separate from the palette id on purpose: this is
 * the VALUE, surge:mdui-palette is which source is active.
 * @param {string} hex Colour, any accepted form.
 * @returns {string} The stored '#rrggbb', or '' when the input was not a colour.
 */
const setCustomSeedColor = hex => {
    const normalized = isValidSeedColor(hex) ? normalizeSeedColor(hex) : '';
    try {
        if (normalized) localStorage.setItem(CUSTOM_SEED_STORAGE_KEY, normalized);
        else localStorage.removeItem(CUSTOM_SEED_STORAGE_KEY);
    } catch (e) {
        // storage unavailable; the colour still applies for this session
    }
    return normalized;
};

/**
 * Read the Material You palette currently applied to <html>.
 * @returns {string} A valid palette id (never undefined).
 */
const getSurgePalette = () => {
    if (typeof document === 'undefined') return DEFAULT_PALETTE_ID;
    const attribute = document.documentElement.getAttribute('data-surge-palette');
    if (attribute === CUSTOM_PALETTE_ID) return CUSTOM_PALETTE_ID;
    return resolvePaletteId(attribute);
};

/**
 * Switch the Material You palette. Idempotent and cheap: the colours live in
 * palettes.css, so this only flips one attribute and lets CSS recompute.
 *
 * This is the ONLY writer of data-surge-palette, and step a1 of the bridge.
 * @param {string} id Palette id from PALETTE_IDS, or CUSTOM_PALETTE_ID to hand
 *     control back to whatever scheme setColorScheme() injected.
 * @returns {string} The palette id that is now applied.
 */
const applySurgePalette = id => {
    const nextId = id === CUSTOM_PALETTE_ID ? CUSTOM_PALETTE_ID : resolvePaletteId(id);
    if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-surge-palette', nextId);
        // The custom palette has no block in palettes.css (a user colour cannot be
        // known at build time), so its tokens come from a runtime <style> element.
        // Install it BEFORE switching the attribute? No: the element is inert until
        // the attribute selects it, so either order paints correctly. It is installed
        // here, after, because a failed generation must leave the previous palette
        // intact rather than pointing the attribute at nothing.
        if (nextId === CUSTOM_PALETTE_ID) {
            const seed = getCustomSeedColor();
            if (seed) installCustomPaletteStyles(seed);
        } else {
            // Leaving the element in place would be harmless (nothing selects it) but
            // it would keep a stale user colour alive across a switch to a built-in.
            removeCustomPaletteStyles();
        }
    }
    return nextId;
};

/**
 * Point <html data-surge-palette> at the palette equivalent to the scheme mdui
 * has already applied. Safe to call at any time; does nothing when no custom
 * scheme is injected.
 *
 * Returns null (not the default id) when there is nothing to adopt, so callers can
 * tell "adopted" from "nothing happened" and decide their own fallback.
 * @returns {string|null} The palette id that was applied, or null when there was
 *     nothing to adopt.
 */
const adoptAppliedScheme = () => {
    const id = paletteFromAppliedScheme();
    if (!id) return null;
    return applySurgePalette(id);
};

/**
 * Reverse lookup: which legacy accent id produces this palette?
 * @param {string} id Palette id.
 * @returns {string|null} Accent id from ACCENT_SEED_COLORS, or null when the
 *     palette has no legacy accent counterpart.
 */
const accentForPalette = id => {
    const entry = PALETTE_IDS.indexOf(resolvePaletteId(id));
    if (entry === -1) return null;
    const seed = PALETTE_SEEDS[entry].seed.toLowerCase();
    return Object.keys(ACCENT_SEED_COLORS).find(
        accent => ACCENT_SEED_COLORS[accent].toLowerCase() === seed
    ) || null;
};

/**
 * Forward mapping: which palette does this legacy accent correspond to?
 *
 * The inverse of accentForPalette(). Needed because the accent menu is a user
 * action that must record its intent as a PALETTE id (the single source of truth),
 * rather than leaving it to be re-derived from storage later.
 * @param {string} accent Accent id from ACCENT_SEED_COLORS.
 * @returns {string|null} A palette id, or null when the seed has no palette.
 */
const paletteForAccent = accent => {
    const seed = ACCENT_SEED_COLORS[accent];
    if (!seed) return null;
    const match = PALETTE_SEEDS.find(
        entry => entry.seed.toLowerCase() === seed.toLowerCase()
    );
    return match ? match.id : null;
};

/**
 * Persist an accent choice into the legacy theme storage without touching redux.
 *
 * redux is a single-writer store (React components dispatch), so this module must
 * not dispatch on its own. It writes the same localStorage key themePersistance.js
 * owns, which is what makes the choice survive a reload; the next user-initiated
 * theme change persists the whole object over it.
 * @param {string} accent Accent id from ACCENT_SEED_COLORS.
 */
const persistAccentPreference = accent => {
    try {
        const raw = localStorage.getItem(THEME_STORAGE_KEY);
        let parsed = null;
        if (raw) {
            try {
                parsed = JSON.parse(raw);
            } catch (e) {
                parsed = null; // a legacy value such as "dark" — replace it
            }
        }
        const next = parsed && typeof parsed === 'object' ? parsed : {};
        next.accent = accent;
        localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
        // localStorage unavailable (private mode, sandboxed iframe): the palette
        // still applies for this session.
    }
};

/**
 * Has the user ever explicitly chosen a legacy accent?
 *
 * This matters because ACCENT_DEFAULT in src/lib/themes/index.js is ACCENT_RED and
 * persistTheme() only writes the `accent` field when it differs from the default.
 * So "tw:theme exists and carries an accent" is exactly "the user picked one",
 * and its absence means the app is on its out-of-the-box accent — which is where
 * the Material You brand seed must win instead of being overridden by the legacy
 * red default.
 *
 * Likewise the "dark"/"light" legacy values (pre-mdui storage format) carry no
 * accent and must not be treated as a choice.
 * @returns {boolean} True when an accent was deliberately stored.
 */
const hasExplicitAccentPreference = () => {
    try {
        const raw = localStorage.getItem(THEME_STORAGE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        return Boolean(parsed && typeof parsed === 'object' && parsed.accent);
    } catch (e) {
        // Unparseable (a legacy "dark"/"light" string) or unavailable storage.
        return false;
    }
};

// Set by noteAccentApplied() the first time the legacy accent path applies a scheme
// in this session. See the gate in shouldAdoptAppliedScheme() for why storage alone
// cannot express this.
let accentAppliedThisSession = false;

/**
 * Record that the legacy accent picker has just driven a scheme. Called from
 * guiHelpers.applyGuiColors() immediately before adoptSchemeAfterApply().
 * @returns {boolean} Always true, so a caller may write `return noteAccentApplied()`.
 */
const noteAccentApplied = () => {
    accentAppliedThisSession = true;
    return true;
};

/**
 * Decide whether a scheme that mdui has just applied should become the Surge
 * palette.
 *
 * Only a real user choice counts. mdui applies a scheme for every legacy accent,
 * including the out-of-the-box default (ACCENT_RED), and treating that as a choice
 * is what once made a fresh profile paint itself coral instead of Surge orange.
 *
 * Lives here rather than in ./index.js so the boot path and the synchronous path
 * below cannot drift apart.
 * @returns {boolean} True when the applied scheme represents a deliberate choice.
 */
const shouldAdoptAppliedScheme = () => {
    const stored = typeof document === 'undefined' ?
        null :
        document.documentElement.getAttribute('data-surge-palette');
    // A stored palette that no accent can produce (lagoon/fern) wins outright: it
    // can only have come from the palette picker, so an unrelated accent must not
    // overwrite it.
    if (stored && !accentForPalette(stored)) return false;
    // Past this point the accent is a legitimate authority, EXCEPT on a genuinely
    // untouched profile, where mdui still applies the out-of-the-box accent
    // (ACCENT_RED) and adopting it would paint a brand-new install coral.
    //
    // The storage heuristic alone cannot express that. persistTheme() deliberately
    // writes nothing when the chosen accent equals the default, so "tw:theme is
    // absent" means EITHER "never chose" OR "chose the default" — and the second
    // case is a real user action: clicking the default accent did nothing at all.
    // The fix is to stop inferring intent from storage and record it directly: the
    // legacy picker announces itself through noteAccentApplied() below, and from
    // that moment on the accent is authoritative for the rest of the session and
    // for every later one (persistAccentPreference writes the accent even when it
    // is the default).
    if (accentAppliedThisSession) return true;
    return hasExplicitAccentPreference();
};


/**
 * Synchronously align the Surge palette with a scheme that was JUST applied by
 * setColorScheme(). Call this immediately after setColorScheme(), and before any
 * code reads a --mdui-color-* token.
 *
 * Why synchronous matters, and why this cannot be left to the MutationObserver in
 * ./index.js:
 *   1. the observer is asynchronous, so a token read in the SAME call stack still
 *      sees the old palette. guiHelpers.applyGuiColors() performs exactly that read
 *      when it derives --menu-bar-background from --mdui-color-surface-container;
 *      the Surge palette rules outrank the scheme just injected, so the read
 *      returned the PREVIOUS palette and --menu-bar-background kept the old colour
 *      until something else happened to rewrite it. That is the 'menu bar needs one
 *      more click than everything else' report.
 *   2. observer batches used to be able to swallow the change entirely (a batch
 *      ending in a style mutation reset the flag), which is how the first click got
 *      eaten.
 * Aligning eagerly removes both dependencies: by the time anyone reads a token, the
 * attribute already points at the right palette.
 * @returns {string|null} The palette id that was adopted, or null when a stored
 *     palette choice takes precedence or no scheme has been injected.
 */
const adoptSchemeAfterApply = () => {
    if (!shouldAdoptAppliedScheme()) return null;
    return adoptAppliedScheme();
};


/**
 * Switch palette AND keep the legacy accent in step. Entry point for the palette
 * picker in the new UI.
 * @param {string} id Palette id from PALETTE_IDS.
 * @returns {string} The palette id that is now applied.
 */
const setSurgePalette = id => {
    const nextId = applySurgePalette(id);
    const accent = accentForPalette(nextId);
    if (accent) persistAccentPreference(accent);
    return nextId;
};

/**
 * Publish the resolved theme state as `surge-theme-changed`.
 *
 * That event is the seam between the two systems:
 * containers/tw-theme-manager-hoc.jsx listens for it and re-runs
 * applyGuiColors(props.reduxTheme), which re-derives every --ui-* variable from
 * the newly active tokens. This module deliberately does NOT call applyGuiColors
 * itself — doing so would make src/lib/themes/guiHelpers.js and this file import
 * each other.
 *
 * Re-entrancy note: applyGuiColors() calls setColorScheme(), which mutates
 * <html> and therefore re-enters the observer in ./index.js. The observer must
 * pass publish:false for exactly that reason, otherwise the two would keep
 * waking each other. The palette change that setColorScheme() represents is
 * already picked up separately by adoptAppliedScheme().
 * @param {object} [options] Options.
 * @param {boolean} [options.publish] Set false to skip the event.
 * @returns {boolean} Whether the resolved mode is dark.
 */
const syncLegacyTheme = (options = {}) => {
    if (typeof document === 'undefined') return false;
    const isDark = resolveIsDark();
    const root = document.documentElement;
    root.setAttribute('data-gui', isDark ? 'dark' : 'light');
    for (const name of LEGACY_MODE_VARIABLES) {
        root.style.setProperty(name, isDark ? 'dark' : 'light');
    }
    if (options.publish === false) return isDark;
    try {
        window.dispatchEvent(new CustomEvent('surge-theme-changed', {
            detail: {
                mode: isDark ? 'dark' : 'light',
                dark: isDark,
                palette: getSurgePalette()
            }
        }));
    } catch (e) {
        // window/CustomEvent unavailable (unit tests without jsdom globals)
    }
    return isDark;
};

export {
    CUSTOM_PALETTE_ID,
    CUSTOM_SEED_STORAGE_KEY,
    getCustomSeedColor,
    setCustomSeedColor,
    DEFAULT_PALETTE_ID,
    PALETTE_IDS,
    PALETTE_SEEDS,
    LEGACY_MODE_VARIABLES,
    accentForPalette,
    adoptAppliedScheme,
    paletteForAccent,
    adoptSchemeAfterApply,
    noteAccentApplied,
    shouldAdoptAppliedScheme,
    applySurgePalette,
    argbFromHex,
    getSurgePalette,
    hasExplicitAccentPreference,
    paletteFromAppliedScheme,
    persistAccentPreference,
    resolveIsDark,
    setSurgePalette,
    syncLegacyTheme
};
