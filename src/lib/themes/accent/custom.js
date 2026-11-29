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

const createCustomAccent = color => {
    const primary = normalizeAccentColor(color) || DEFAULT_CUSTOM_ACCENT_COLOR;
    const dark = mixColor(primary, 0, 0.2);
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
