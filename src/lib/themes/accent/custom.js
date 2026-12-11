const DEFAULT_CUSTOM_ACCENT_COLOR = '#ff6b35';

/**
 * @param {string} color Hex color, with an optional # prefix.
 * @returns {string} Normalized #rrggbb color, or an empty string for invalid input.
 */
const normalizeAccentColor = color => {
    if (typeof color !== 'string') return '';
    const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
    if (!match) return '';
    const digits = match[1].length === 3 ?
        match[1].split('').map(char => char + char)
            .join('') : match[1];
    return `#${digits.toLowerCase()}`;
};

const mixColor = (color, target, amount) => {
    const channels = [1, 3, 5].map(offset => {
        const value = parseInt(color.slice(offset, offset + 2), 16);
        return Math.round(value + ((target - value) * amount)).toString(16)
            .padStart(2, '0');
    });
    return `#${channels.join('')}`;
};

const relativeLuminance = color => {
    const channels = [1, 3, 5].map(offset => {
        const value = parseInt(color.slice(offset, offset + 2), 16) / 255;
        return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return (channels[0] * 0.2126) + (channels[1] * 0.7152) + (channels[2] * 0.0722);
};

// The dark derivative backs tertiary text/links and the lumen focus ring, so it must
// stay legible on light surfaces: keep darkening (hue preserved) until its contrast
// against white reaches 4.5:1. Colors that already pass keep the original derivation.
const darkDerivative = color => {
    let dark = mixColor(color, 0, 0.2);
    for (let i = 0; i < 12 && (1.05 / (relativeLuminance(dark) + 0.05)) < 4.5; i++) {
        dark = mixColor(dark, 0, 0.15);
    }
    return dark;
};

const createCustomAccent = color => {
    const primary = normalizeAccentColor(color) || DEFAULT_CUSTOM_ACCENT_COLOR;
    const dark = darkDerivative(primary);
    return {
        guiColors: {
            'motion-primary': primary,
            'motion-primary-transparent': `${primary}e6`,
            'motion-tertiary': dark,
            'looks-secondary': primary,
            'looks-transparent': `${primary}59`,
            'looks-light-transparent': `${primary}26`,
            'looks-secondary-dark': dark,
            'extensions-primary': primary,
            'extensions-tertiary': dark,
            'extensions-transparent': `${primary}59`,
            'extensions-light': mixColor(primary, 255, 0.65),
            'drop-highlight': mixColor(primary, 255, 0.35)
        },
        blockColors: {
            checkboxActiveBackground: primary,
            checkboxActiveBorder: dark
        }
    };
};

export {
    createCustomAccent,
    DEFAULT_CUSTOM_ACCENT_COLOR,
    normalizeAccentColor
};
