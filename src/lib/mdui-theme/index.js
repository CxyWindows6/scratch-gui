// Surge Editor — mdui (Material Design 3) theme bootstrap.
//
// Responsibilities, in order:
//   1. Apply the Material You palette (a data attribute; the colours themselves
//      are generated into ./palettes.css, see ./check-tokens.mjs).
//   2. Apply and persist the light/dark/auto mode.
//   3. Keep the legacy scratch-gui theme in step through ./md3-theme-sync.js.
//   4. Keep <meta name="theme-color"> in step (single writer of that tag;
//      src/lib/themes/guiHelpers.js delegates here).
//
// The palette is NOT applied with mdui setColorScheme() any more. setColorScheme
// injects a <style> element plus a class on <html>, which (a) duplicates what
// palettes.css already provides, and (b) loses to the Surge rules in the cascade
// anyway. The legacy accent path still calls setColorScheme() — that call is what
// adoptAppliedScheme() below reads back to recognise the user's accent choice.
//
// Storage keys:
//   surge:mdui-theme     light|dark|auto          (pre-existing, unchanged)
//   surge:mdui-palette   a palette id from ./md3-palettes.js
// The second key is only written when the palette is chosen explicitly, i.e. when
// it cannot be inferred from the legacy accent. See shouldAdoptAppliedScheme().

import {removeColorScheme, setTheme} from 'mdui';
import {
    CUSTOM_PALETTE_ID,
    DEFAULT_PALETTE_ID,
    PALETTE_IDS,
    PALETTE_SEEDS,
    accentForPalette,
    adoptAppliedScheme,
    applySurgePalette,
    getCustomSeedColor,
    getSurgePalette,
    hasExplicitAccentPreference,
    setCustomSeedColor,
    adoptSchemeAfterApply,
    noteAccentApplied,
    paletteForAccent,
    shouldAdoptAppliedScheme,
    persistAccentPreference,
    resolveIsDark,
    setSurgePalette,
    syncLegacyTheme
} from './md3-theme-sync';

// Follows the existing `surge:` localStorage prefix convention and does not
// collide with any other key. MODE_STORAGE_KEY keeps its original name/value so
// preferences stored by earlier builds still load.
const STORAGE_KEY = 'surge:mdui-theme';
const PALETTE_STORAGE_KEY = 'surge:mdui-palette';

const DEFAULT_MODE = 'auto';
const MODES = ['light', 'dark', 'auto'];

/**
 * @returns {'light'|'dark'|'auto'} The persisted theme mode, or 'auto' if
 *     nothing is stored (or localStorage is unavailable).
 */
const getSurgeThemeMode = () => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return MODES.indexOf(stored) === -1 ? DEFAULT_MODE : stored;
    } catch (e) {
        // localStorage may be unavailable (private mode, sandboxed iframe)
        return DEFAULT_MODE;
    }
};

/**
 * @returns {string|null} The explicitly chosen palette id, or null when the
 *     palette should follow the legacy accent.
 */
const getStoredPaletteId = () => {
    try {
        const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
        return PALETTE_IDS.indexOf(stored) === -1 ? null : stored;
    } catch (e) {
        return null;
    }
};


/**
 * Synchronize the <meta name="theme-color"> tag with the current MD3 surface
 * container colour.
 *
 * This is the single writer of the meta tag (guiHelpers.js delegates here).
 * When the mdui token is unavailable it falls back to the legacy
 * --menu-bar-background variable, which applyGuiColors keeps up to date.
 */
const syncThemeColorMeta = () => {
    try {
        let meta = document.head.querySelector('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.setAttribute('name', 'theme-color');
            document.head.appendChild(meta);
        }
        const rootStyle = getComputedStyle(document.documentElement);
        let value = rootStyle.getPropertyValue('--mdui-color-surface-container').trim();
        if (!value) {
            value = rootStyle.getPropertyValue('--menu-bar-background').trim();
        }
        if (value) {
            // --mdui-color-* tokens hold bare "R, G, B" components; anything
            // else is already a full CSS color.
            meta.setAttribute(
                'content',
                /^[\d.,\s]+$/.test(value) ? `rgb(${value})` : value
            );
        }
    } catch (e) {
        // ignore
    }
};

// Signature of the last change published as a `surge-theme-changed` event.
// setSurgeThemeMode() and the media-query listener both publish, and mdui may
// report a mode that was already active; the signature keeps that from turning
// into repeated applyGuiColors() work, which is cheap but not free.
let lastPublishedSignature = null;

/**
 * Publish the resolved theme state as the `surge-theme-changed` event that
 * containers/tw-theme-manager-hoc.jsx listens for.
 * @param {boolean} [force] Publish even when nothing changed.
 */
const publishThemeChange = (force = false) => {
    const isDark = resolveIsDark();
    const palette = getSurgePalette();
    const signature = `${isDark ? 'dark' : 'light'}|${palette}`;
    if (!force && signature === lastPublishedSignature) return;
    lastPublishedSignature = signature;
    try {
        window.dispatchEvent(new CustomEvent('surge-theme-changed', {
            detail: {mode: isDark ? 'dark' : 'light', dark: isDark, palette}
        }));
    } catch (e) {
        // ignore
    }
};

/**
 * Apply a theme mode to the mdui theme system and persist the choice.
 * @param {'light'|'dark'|'auto'} mode The mode to apply. Invalid values fall
 *     back to 'auto'.
 * @returns {'light'|'dark'|'auto'} The mode that was actually applied.
 */
const setSurgeThemeMode = mode => {
    const nextMode = MODES.indexOf(mode) === -1 ? DEFAULT_MODE : mode;
    setTheme(nextMode);
    try {
        localStorage.setItem(STORAGE_KEY, nextMode);
    } catch (e) {
        // ignore
    }
    // setTheme() mutates <html> class synchronously, but the class may already
    // have been correct (so no mutation record is produced). Sync and publish
    // explicitly instead of waiting for the observer.
    syncLegacyTheme();
    requestAnimationFrame(() => {
        syncThemeColorMeta();
        publishThemeChange();
    });
    return nextMode;
};

/**
 * Choose the Material You palette and remember the choice.
 * @param {string} id Palette id from ./md3-palettes.js.
 * @returns {string} The palette id that is now applied.
 */
const setSurgePalettePreference = id => {
    const nextId = setSurgePalette(id);
    try {
        localStorage.setItem(PALETTE_STORAGE_KEY, nextId);
    } catch (e) {
        // ignore
    }
    return nextId;
};

/**
 * Apply a user-chosen colour as the active palette and remember it.
 *
 * This is the colour-picker entry point. The VALUE and the CHOICE are stored
 * separately on purpose: surge:mdui-custom-color holds the colour, surge:mdui-palette
 * holds which source is active. That way picking a built-in palette and coming back
 * to "custom" restores the colour the user last chose instead of losing it.
 * @param {string} hex Colour in any accepted form (#rgb, #rrggbb, with/without #).
 * @returns {string} The stored '#rrggbb', or '' when the input was not a colour.
 */
const setSurgeCustomColor = hex => {
    const normalized = setCustomSeedColor(hex);
    if (!normalized) return '';
    // applySurgePalette installs the runtime <style> when the id is 'custom' (see
    // md3-theme-sync.js), so ordering is not delicate here — but the colour must be
    // stored first so the stylesheet is generated from the new value, not the old.
    setSurgePalettePreference(CUSTOM_PALETTE_ID);
    return normalized;
};

/**
 * Drop the custom colour and go back to the default palette. Also clears the stored
 * value, so "reset" means reset rather than "switch away and keep it hidden".
 * @returns {string} The palette id that is now active.
 */
const clearSurgeCustomColor = () => {
    setCustomSeedColor('');
    return setSurgePalettePreference(DEFAULT_PALETTE_ID);
};

/**
 * Initialize the mdui theme: apply the palette, then the theme mode, then bring
 * the legacy theme system in step.
 *
 * If options.mode is omitted the previously persisted mode is used (which itself
 * defaults to 'auto' on first run), so a user's choice survives reloads instead of
 * being reset on every boot.
 * @param {object} [options] Options object.
 * @param {string} [options.palette] Palette id; overrides the stored choice.
 * @param {string} [options.mode] Theme mode: 'light', 'dark' or 'auto'.
 */
const initSurgeTheme = (options = {}) => {
    // (1) Palette. The stored explicit choice wins; otherwise the CSS default
    // (the brand seed) is already in effect and the legacy accent will refine it
    // through adoptAppliedScheme() below.
    const stored = getStoredPaletteId();
    if (options.palette) {
        applySurgePalette(options.palette);
    } else if (stored) {
        applySurgePalette(stored);
    } else if (shouldAdoptAppliedScheme()) {
        // The user has a stored accent and no palette choice of their own: start
        // from the accent's equivalent palette. adoptAppliedScheme() is a no-op
        // when applyGuiColors() has not injected a scheme yet, so fall back to the
        // brand default rather than leaving the attribute unset.
        if (!adoptAppliedScheme()) applySurgePalette(DEFAULT_PALETTE_ID);
    } else {
        applySurgePalette(DEFAULT_PALETTE_ID);
    }

    // (2) Mode.
    setSurgeThemeMode(options.mode || getSurgeThemeMode());

    // (3) Legacy bridge.
    syncLegacyTheme();

    try {
        // A class change on <html> means mdui re-resolved light/dark (its own
        // system-preference listener does this in auto mode, and setTheme() does
        // it for an explicit choice). Adopt any newly injected colour scheme,
        // mirror the mode to the legacy variables and publish.
        //
        // A style change means applyGuiColors() rewrote the legacy --ui-*
        // variables; there is nothing to reconcile then, only the meta tag.
        if (window.MutationObserver && !window.__surgeThemeColorObserver) {
            window.__surgeThemeColorObserver = new MutationObserver(mutations => {
                // A batch may contain BOTH a class change (setColorScheme swapping
                // the scheme class) and style changes (applyGuiColors writing ~50
                // inline --* variables right afterwards). The previous version used
                // last-mutation-wins, so a batch that ENDED with a style write reset
                // the flag to false and the adoption was silently skipped. Because
                // applyGuiColors always writes styles after setColorScheme, that was
                // the common case: the first click was swallowed and the user had to
                // click again. The flag must be sticky (OR), not last-wins.
                let modeOrSchemeChanged = false;
                for (const mutation of mutations) {
                    if (mutation.attributeName === 'class') modeOrSchemeChanged = true;
                }
                if (modeOrSchemeChanged) {
                    if (shouldAdoptAppliedScheme()) adoptAppliedScheme();
                    // publish:false is what keeps this from looping. Publishing
                    // wakes tw-theme-manager-hoc, which runs applyGuiColors(),
                    // which calls setColorScheme(), which mutates <html> again —
                    // and this observer would fire once more. The palette side of
                    // that change is handled by adoptAppliedScheme() above, so
                    // nothing is lost by staying quiet here. The initial
                    // syncLegacyTheme() in initSurgeTheme() does publish, which is
                    // what gets the legacy variables their first correct value.
                    syncLegacyTheme({publish: false});
                }
                syncThemeColorMeta();
            });
            window.__surgeThemeColorObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ['class', 'style']
            });
        }
        if (window.matchMedia && !window.__surgeThemeColorMediaQuery) {
            // Guard flag mirrors __surgeThemeColorObserver above so repeated
            // initSurgeTheme() calls do not stack duplicate change listeners.
            window.__surgeThemeColorMediaQuery =
                window.matchMedia('(prefers-color-scheme: dark)');
            window.__surgeThemeColorMediaQuery.addEventListener('change', () => {
                // In auto mode the mdui class does not change here (the media
                // query inside mdui.css does), so mirror the mode explicitly.
                syncLegacyTheme();
                syncThemeColorMeta();
                publishThemeChange();
            });
        }
    } catch (e) {
        // ignore
    }
};

/**
 * Restore mdui's stock look: drop the custom colour scheme, go back to the default
 * palette, reset the mode to 'auto' and clear both persisted choices.
 */
const removeSurgeTheme = () => {
    removeColorScheme();
    applySurgePalette(DEFAULT_PALETTE_ID);
    setTheme(DEFAULT_MODE);
    try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(PALETTE_STORAGE_KEY);
    } catch (e) {
        // ignore
    }
    syncLegacyTheme();
};

export {
    // mode
    getSurgeThemeMode,
    setSurgeThemeMode,
    // palette
    PALETTE_IDS,
    PALETTE_SEEDS,
    DEFAULT_PALETTE_ID,
    getCustomSeedColor,
    getSurgePalette,
    getStoredPaletteId,
    setCustomSeedColor,
    hasExplicitAccentPreference,
    setSurgePalettePreference,
    setSurgeCustomColor,
    clearSurgeCustomColor,
    // lifecycle + legacy bridge
    initSurgeTheme,
    removeSurgeTheme,
    syncLegacyTheme,
    syncThemeColorMeta,
    // re-exports so callers only need one import for theming
    accentForPalette,
    adoptSchemeAfterApply,
    paletteForAccent,
    noteAccentApplied,
    applySurgePalette,
    persistAccentPreference,
    resolveIsDark,
    setSurgePalette
};
