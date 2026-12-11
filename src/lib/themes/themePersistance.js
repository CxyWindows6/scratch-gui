import {ACCENT_CUSTOM, ACCENT_MAP, BLOCKS_CUSTOM, DEFAULT_CUSTOM_ACCENT_COLOR, Theme, normalizeAccentColor} from '.';

const matchMedia = query => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null);
const PREFERS_HIGH_CONTRAST_QUERY = matchMedia('(prefers-contrast: more)');
const PREFERS_DARK_QUERY = matchMedia('(prefers-color-scheme: dark)');

const STORAGE_KEY = 'tw:theme';
// Read only for a one-time migration; the theme system no longer depends on the old bridge.
const LEGACY_MODE_KEY = 'surge:mdui-theme';
const LEGACY_PALETTE_KEY = 'surge:mdui-palette';
const LEGACY_CUSTOM_COLOR_KEY = 'surge:mdui-custom-color';
const LEGACY_CUSTOM_PALETTES = {
    lagoon: '#00696d',
    fern: '#386a20'
};
// Round 5 GUI theme rename: migrate legacy storage keys to the new keys.
const LEGACY_GUI_MAP = {light: 'lumen', dark: 'onyx', midnight: 'onyx', ember: 'hearth'};

/**
 * @returns {Theme} detected theme
 */
const systemPreferencesTheme = () => {
    let theme = PREFERS_DARK_QUERY && PREFERS_DARK_QUERY.matches ? Theme.onyx : Theme.lumen;
    if (PREFERS_HIGH_CONTRAST_QUERY && PREFERS_HIGH_CONTRAST_QUERY.matches) {
        theme = theme.set('blocks', Theme.highContrast.blocks);
    }
    return theme;
};

/**
 * @param {function} onChange callback; no guarantees about arguments
 * @returns {function} call to remove event listeners to prevent memory leak
 */
const onSystemPreferenceChange = onChange => {
    const queries = [PREFERS_HIGH_CONTRAST_QUERY, PREFERS_DARK_QUERY].filter(query =>
        query && query.addEventListener && query.removeEventListener
    );
    queries.forEach(query => query.addEventListener('change', onChange));
    return () => queries.forEach(query => query.removeEventListener('change', onChange));
};

/**
 * @returns {Theme} the theme
 */
const detectTheme = () => {
    const systemPreferences = systemPreferencesTheme();
    try {
        const local = localStorage.getItem(STORAGE_KEY);
        let parsed = {};
        if (['dark', 'light', 'lumen', 'onyx', 'hearth', 'midnight', 'ember'].includes(local)) {
            parsed.gui = local;
        } else {
            try {
                const value = JSON.parse(local);
                if (value && typeof value === 'object' && !Array.isArray(value)) parsed = value;
            } catch (e) {
                // Ignore a damaged preference, but still try to migrate older settings.
            }
        }

        const legacyMode = localStorage.getItem(LEGACY_MODE_KEY);
        const legacyPalette = localStorage.getItem(LEGACY_PALETTE_KEY);
        const legacyColor = localStorage.getItem(LEGACY_CUSTOM_COLOR_KEY);
        if (legacyMode === 'light' || legacyMode === 'dark') parsed.gui = legacyMode;
        if (!normalizeAccentColor(parsed.customAccent) && normalizeAccentColor(legacyColor)) {
            parsed.customAccent = normalizeAccentColor(legacyColor);
        }
        if (legacyPalette === ACCENT_CUSTOM && normalizeAccentColor(parsed.customAccent)) {
            parsed.accent = ACCENT_CUSTOM;
        } else if (Object.prototype.hasOwnProperty.call(LEGACY_CUSTOM_PALETTES, legacyPalette)) {
            parsed.accent = ACCENT_CUSTOM;
            parsed.customAccent = LEGACY_CUSTOM_PALETTES[legacyPalette];
        } else if (Object.prototype.hasOwnProperty.call(ACCENT_MAP, legacyPalette)) {
            parsed.accent = legacyPalette;
        }
        if (Object.prototype.hasOwnProperty.call(LEGACY_GUI_MAP, parsed.gui)) {
            parsed.gui = LEGACY_GUI_MAP[parsed.gui];
        }
        if (legacyMode || legacyPalette || legacyColor) {
            // Remove the obsolete keys only after the replacement has been saved successfully.
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
                localStorage.removeItem(LEGACY_MODE_KEY);
                localStorage.removeItem(LEGACY_PALETTE_KEY);
                localStorage.removeItem(LEGACY_CUSTOM_COLOR_KEY);
            } catch (e) {
                // A storage write failure must not prevent applying the migrated theme for this session.
            }
        }

        // Any invalid values in storage will be handled by Theme itself.
        return new Theme(
            parsed.accent || systemPreferences.accent,
            parsed.gui || systemPreferences.gui,
            parsed.blocks === BLOCKS_CUSTOM ? systemPreferences.blocks : parsed.blocks || systemPreferences.blocks,
            parsed.customAccent
        );
    } catch (e) {
        // Storage may be unavailable in private mode or a sandboxed iframe.
    }
    return systemPreferences;
};

/**
 * @param {Theme} theme the theme
 */
const persistTheme = theme => {
    const systemPreferences = systemPreferencesTheme();
    const nonDefaultSettings = {gui: theme.gui};
    if (theme.accent !== systemPreferences.accent) {
        nonDefaultSettings.accent = theme.accent;
    }
    if (theme.accent === ACCENT_CUSTOM || theme.customAccent !== DEFAULT_CUSTOM_ACCENT_COLOR) {
        nonDefaultSettings.customAccent = theme.customAccent;
    }
    // Custom blocks are managed by the addon at runtime, so do not save them here.
    if (theme.blocks !== systemPreferences.blocks && theme.blocks !== BLOCKS_CUSTOM) {
        nonDefaultSettings.blocks = theme.blocks;
    }
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nonDefaultSettings));
    } catch (e) {
        // Storage may be unavailable; the selected theme still works for this session.
    }
};

export {
    onSystemPreferenceChange,
    detectTheme,
    persistTheme
};
