import {BLOCKS_CUSTOM, BLOCKS_MAP, GUI_AUTO, GUI_HEARTH, GUI_LUMEN, GUI_MAP, GUI_ONYX, Theme} from '.';

const matchMedia = query => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null);
const PREFERS_HIGH_CONTRAST_QUERY = matchMedia('(prefers-contrast: more)');
const PREFERS_DARK_QUERY = matchMedia('(prefers-color-scheme: dark)');

const STORAGE_KEY = 'tw:theme';
// Read only for a one-time migration; the theme system no longer depends on the old bridge.
const LEGACY_MODE_KEY = 'surge:mdui-theme';
const LEGACY_PALETTE_KEY = 'surge:mdui-palette';
const LEGACY_CUSTOM_COLOR_KEY = 'surge:mdui-custom-color';
const LEGACY_KEYS = [LEGACY_MODE_KEY, LEGACY_PALETTE_KEY, LEGACY_CUSTOM_COLOR_KEY];
// Round 5 GUI theme rename: migrate legacy storage keys to the new keys.
const LEGACY_GUI_MAP = {light: 'lumen', dark: 'onyx', midnight: 'onyx', ember: 'hearth'};
const STRING_GUI_VALUES = ['auto', 'light', 'dark', 'lumen', 'onyx', 'hearth', 'midnight', 'ember'];
const GUI_THEME_MAP = {
    [GUI_LUMEN]: Theme.lumen,
    [GUI_ONYX]: Theme.onyx,
    [GUI_HEARTH]: Theme.hearth
};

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
 * Resolve a GUI preference to a concrete Theme. Auto always follows the system color scheme.
 * @param {string} gui concrete GUI id or the auto sentinel
 * @returns {Theme} resolved theme
 */
const resolveGuiTheme = gui => {
    const systemTheme = systemPreferencesTheme();
    if (gui === GUI_AUTO || !Object.prototype.hasOwnProperty.call(GUI_THEME_MAP, gui)) return systemTheme;
    return GUI_THEME_MAP[gui].set('blocks', systemTheme.blocks);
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

const getStorageItem = key => {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return null;
    }
};

const normalizeGui = gui => {
    const mapped = Object.prototype.hasOwnProperty.call(LEGACY_GUI_MAP, gui) ? LEGACY_GUI_MAP[gui] : gui;
    return mapped === GUI_AUTO || Object.prototype.hasOwnProperty.call(GUI_MAP, mapped) ? mapped : null;
};

const normalizeBlocks = blocks => (
    blocks !== BLOCKS_CUSTOM && Object.prototype.hasOwnProperty.call(BLOCKS_MAP, blocks) ? blocks : null
);

/**
 * Read and, when needed, migrate the stored preference. Deprecated accent fields and
 * legacy MDUI keys are removed only after the sanitized replacement is saved.
 * @param {boolean} migrate whether to write the sanitized preference
 * @returns {object} normalized gui/blocks preference
 */
const readThemePreference = (migrate = true) => {
    const local = getStorageItem(STORAGE_KEY);
    let parsed = {};
    let storedString = false;
    if (typeof local === 'string' && STRING_GUI_VALUES.includes(local)) {
        parsed.gui = local;
        storedString = true;
    } else if (local !== null) {
        try {
            const value = JSON.parse(local);
            if (value && typeof value === 'object' && !Array.isArray(value)) parsed = value;
        } catch (e) {
            // Ignore a damaged preference, but still try to migrate older settings.
        }
    }

    const legacyMode = getStorageItem(LEGACY_MODE_KEY);
    const legacyPalette = getStorageItem(LEGACY_PALETTE_KEY);
    const legacyColor = getStorageItem(LEGACY_CUSTOM_COLOR_KEY);
    const hasLegacyKeys = legacyMode !== null || legacyPalette !== null || legacyColor !== null;

    let gui = normalizeGui(parsed.gui);
    if (!gui && (legacyMode === 'light' || legacyMode === 'dark')) {
        gui = normalizeGui(legacyMode);
    }
    const blocks = normalizeBlocks(parsed.blocks);
    const sanitized = {};
    if (gui) sanitized.gui = gui;
    if (blocks) sanitized.blocks = blocks;

    const hasDeprecatedFields = Object.prototype.hasOwnProperty.call(parsed, 'accent') ||
        Object.prototype.hasOwnProperty.call(parsed, 'customAccent');
    const hasUnknownFields = Object.keys(parsed).some(key => key !== 'gui' && key !== 'blocks');
    const normalizedChanged = (parsed.gui || null) !== gui ||
        (parsed.blocks || null) !== blocks;
    const needsMigration = storedString || hasLegacyKeys || hasDeprecatedFields ||
        hasUnknownFields || normalizedChanged;

    if (migrate && needsMigration) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
        } catch (e) {
            // A storage write failure must not prevent applying the migrated theme for this session,
            // and the legacy keys must remain until a replacement can be saved.
            return {gui, blocks};
        }
        if (hasLegacyKeys) {
            LEGACY_KEYS.forEach(key => {
                try {
                    localStorage.removeItem(key);
                } catch (e) {
                    // Try the remaining keys; a later detection will retry any failed removals.
                }
            });
        }
    }

    return {gui, blocks};
};

/**
 * @returns {string} stored GUI preference, including the auto sentinel
 */
const detectGuiTheme = () => {
    const {gui} = readThemePreference(false);
    return gui || GUI_AUTO;
};

/**
 * @returns {Theme} the concrete theme
 */
const detectTheme = () => {
    const {gui, blocks} = readThemePreference();
    const baseTheme = resolveGuiTheme(gui);
    return new Theme(
        baseTheme.accent,
        baseTheme.gui,
        blocks || baseTheme.blocks
    );
};

/**
 * @param {Theme} theme the theme
 * @param {string} [gui] optional GUI preference, including the auto sentinel
 */
const persistTheme = (theme, gui = theme.gui) => {
    const preferredGui = gui === GUI_AUTO || Object.prototype.hasOwnProperty.call(GUI_MAP, gui) ? gui : theme.gui;
    const settings = {gui: preferredGui};
    // Custom blocks are managed by the addon at runtime, so do not save them here.
    if (theme.blocks !== BLOCKS_CUSTOM) settings.blocks = theme.blocks;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
        // Storage may be unavailable; the selected theme still works for this session.
    }
};

export {
    onSystemPreferenceChange,
    detectTheme,
    detectGuiTheme,
    resolveGuiTheme,
    persistTheme
};
