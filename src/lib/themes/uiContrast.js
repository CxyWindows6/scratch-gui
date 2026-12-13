const UI_CONTRAST_STORAGE_KEY = 'tw:ui-contrast';
const UI_CONTRAST_DEFAULT = 0;
const UI_CONTRAST_EVENT = 'tw:ui-contrast-change';

const NEUTRAL_TOKEN_ROLES = {
    'ui-primary': 'surface',
    'ui-secondary': 'surface',
    'ui-tertiary': 'surface',
    'ui-modal-background': 'surface',
    'ui-modal-foreground': 'foreground',
    'ui-modal-header-background': 'surface',
    'ui-modal-header-foreground': 'foreground',
    'ui-white': 'surface',
    'ui-white-dim': 'overlay',
    'ui-white-transparent': 'overlay',
    'ui-transparent': 'overlay',
    'ui-black-transparent': 'overlay',
    'ui-modal-overlay': 'overlay',
    'text-primary': 'foreground',
    'text-primary-transparent': 'foreground',
    'menu-bar-background': 'surface',
    'menu-bar-foreground': 'foreground',
    'assets-background': 'surface',
    'input-background': 'surface',
    'popover-background': 'surface',
    'shadow': 'overlay',
    'shadow-drag': 'overlay',
    'badge-background': 'surface',
    'badge-border': 'overlay',
    'fullscreen-background': 'surface',
    'fullscreen-accent': 'surface',
    'page-background': 'surface',
    'page-foreground': 'foreground',
    'project-title-inactive': 'overlay',
    'project-title-hover': 'overlay',
    'paint-ui-pane-border': 'overlay',
    'paint-text-primary': 'foreground',
    'paint-form-border': 'overlay',
    'paint-input-background': 'surface',
    'paint-popover-background': 'surface'
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * @param {*} value stored or user-supplied contrast
 * @returns {number} integer contrast in the inclusive 0-100 range
 */
const normalizeUiContrast = value => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(clamp(number, 0, 100)) : UI_CONTRAST_DEFAULT;
};

const parseAlpha = value => {
    if (typeof value === 'undefined') return 1;
    const alpha = value.endsWith('%') ? parseFloat(value) / 100 : parseFloat(value);
    return Number.isFinite(alpha) ? clamp(alpha, 0, 1) : 1;
};

const parseHex = color => {
    const match = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(color);
    if (!match) return null;
    let digits = match[1];
    if (digits.length === 3 || digits.length === 4) {
        digits = digits.split('').map(digit => digit + digit)
            .join('');
    }
    const rgb = [0, 2, 4].map(offset => parseInt(digits.slice(offset, offset + 2), 16));
    const alpha = digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1;
    return {rgb, alpha};
};

const parseRgb = color => {
    const match = /^rgba?\(\s*([^)]+)\)$/i.exec(color);
    if (!match) return null;
    const parts = match[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length !== 3 && parts.length !== 4) return null;
    const rgb = parts.slice(0, 3).map(part => {
        const channel = part.endsWith('%') ? parseFloat(part) * 2.55 : parseFloat(part);
        return Number.isFinite(channel) ? Math.round(clamp(channel, 0, 255)) : null;
    });
    if (rgb.includes(null)) return null;
    return {rgb, alpha: parseAlpha(parts[3])};
};

const hslToRgb = (hue, saturation, lightness) => {
    const h = ((hue % 360) + 360) % 360 / 360;
    const s = clamp(saturation / 100, 0, 1);
    const l = clamp(lightness / 100, 0, 1);
    if (s === 0) return [l, l, l].map(channel => Math.round(channel * 255));
    const q = l < 0.5 ? l * (1 + s) : l + s - (l * s);
    const p = (2 * l) - q;
    const hueToChannel = t => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + ((q - p) * 6 * t);
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + ((q - p) * ((2 / 3) - t) * 6);
        return p;
    };
    return [h + (1 / 3), h, h - (1 / 3)].map(hueToChannel)
        .map(channel => Math.round(channel * 255));
};

const parseHsl = color => {
    const match = /^hsla?\(\s*([^)]+)\)$/i.exec(color);
    if (!match) return null;
    const parts = match[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length !== 3 && parts.length !== 4) return null;
    const hue = parseFloat(parts[0]);
    const saturation = parseFloat(parts[1]);
    const lightness = parseFloat(parts[2]);
    if (![hue, saturation, lightness].every(Number.isFinite)) return null;
    return {rgb: hslToRgb(hue, saturation, lightness), alpha: parseAlpha(parts[3])};
};

const parseColor = color => parseHex(color) || parseRgb(color) || parseHsl(color);

const resolveColor = (name, colors, seen = new Set()) => {
    if (seen.has(name)) return null;
    const value = colors[name];
    if (typeof value !== 'string') return null;
    const variableMatch = /^var\(--([\w-]+)\)$/.exec(value.trim());
    if (!variableMatch) return value;
    seen.add(name);
    return resolveColor(variableMatch[1], colors, seen);
};

const formatColor = ({rgb, alpha}) => {
    const channels = rgb.map(channel => {
        const rounded = Math.round(clamp(channel, 0, 255));
        return rounded.toString(16)
            .padStart(2, '0');
    });
    if (alpha >= 0.999) return `#${channels.join('')}`;
    return `rgba(${channels.map(channel => parseInt(channel, 16)).join(',')},${Number(alpha.toFixed(3))})`;
};

const scaleRgb = (rgb, amount, lighten) => rgb.map(channel => (
    lighten ? Math.min(247, channel + ((255 - channel) * amount)) : Math.max(6, channel * (1 - amount))
));

/**
 * Adjust neutral GUI tokens only. Block palettes, stage colors and semantic accent
 * tokens are deliberately outside the allowlist and remain byte-for-byte unchanged.
 * @param {object} colors GUI token object
 * @param {*} contrast contrast in the inclusive 0-100 range
 * @returns {object} a new GUI token object
 */
const applyUiContrast = (colors, contrast) => {
    const normalizedContrast = normalizeUiContrast(contrast);
    if (normalizedContrast === 0) return {...colors};
    const amount = normalizedContrast / 100;
    const isDark = colors['color-scheme'] === 'dark';
    const adjusted = {...colors};

    for (const [name, role] of Object.entries(NEUTRAL_TOKEN_ROLES)) {
        const color = resolveColor(name, colors);
        const parsed = color ? parseColor(color) : null;
        if (!parsed) continue;
        let {rgb, alpha} = parsed;
        if (role === 'surface') {
            rgb = scaleRgb(rgb, amount * (isDark ? 0.28 : 0.12), false);
        } else if (role === 'foreground') {
            rgb = scaleRgb(rgb, amount * (isDark ? 0.22 : 0.30), isDark);
            if (alpha < 1) alpha = clamp(alpha * (1 + amount), 0, 1);
        } else {
            alpha = clamp(alpha * (1 + (1.5 * amount)), 0, 1);
        }
        adjusted[name] = formatColor({rgb, alpha});
    }

    return adjusted;
};

let sessionContrast = UI_CONTRAST_DEFAULT;

const detectUiContrast = () => {
    try {
        const stored = localStorage.getItem(UI_CONTRAST_STORAGE_KEY);
        if (stored !== null && stored !== '') {
            const value = Number(stored);
            if (Number.isFinite(value)) return normalizeUiContrast(value);
        }
    } catch (e) {
        // Fall back to the session-only preference below.
    }
    return sessionContrast;
};

const notifyUiContrastChange = () => {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    if (typeof window.Event === 'function') {
        window.dispatchEvent(new window.Event(UI_CONTRAST_EVENT));
    }
};

/**
 * @param {*} contrast contrast in the inclusive 0-100 range
 * @returns {number} the normalized contrast that was applied
 */
const persistUiContrast = contrast => {
    const normalizedContrast = normalizeUiContrast(contrast);
    sessionContrast = normalizedContrast;
    try {
        localStorage.setItem(UI_CONTRAST_STORAGE_KEY, String(normalizedContrast));
    } catch (e) {
        // Keep the preference for this session when storage is unavailable.
    }
    notifyUiContrastChange();
    return normalizedContrast;
};

/**
 * @param {function} onChange callback invoked after a same-tab or cross-tab change
 * @returns {function} call to remove event listeners
 */
const onUiContrastChange = onChange => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {};
    const handleStorage = event => {
        if (!event || event.key === UI_CONTRAST_STORAGE_KEY) onChange();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(UI_CONTRAST_EVENT, onChange);
    return () => {
        window.removeEventListener('storage', handleStorage);
        window.removeEventListener(UI_CONTRAST_EVENT, onChange);
    };
};

export {
    UI_CONTRAST_STORAGE_KEY,
    UI_CONTRAST_DEFAULT,
    UI_CONTRAST_EVENT,
    normalizeUiContrast,
    detectUiContrast,
    persistUiContrast,
    applyUiContrast,
    onUiContrastChange
};
