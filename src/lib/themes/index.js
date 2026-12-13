import defaultsDeep from 'lodash.defaultsdeep';

import * as accentPurple from './accent/purple';
import * as accentBlue from './accent/blue';
import * as accentRed from './accent/red';
import * as accentRainbow from './accent/rainbow';
import * as accentGray from './accent/gray';
import * as accentOrange from './accent/orange';
import {createCustomAccent, DEFAULT_CUSTOM_ACCENT_COLOR, normalizeAccentColor} from './accent/custom';

import * as guiLumen from './gui/lumen';
import * as guiOnyx from './gui/onyx';
import * as guiHearth from './gui/hearth';

import * as blocksThree from './blocks/three';
import * as blocksHighContrast from './blocks/high-contrast';
import * as blocksDark from './blocks/dark';

const ACCENT_PURPLE = 'purple';
const ACCENT_BLUE = 'blue';
const ACCENT_RED = 'red';
const ACCENT_GRAY = 'gray';
const ACCENT_RAINBOW = 'rainbow';
const ACCENT_ORANGE = 'orange';
const ACCENT_CUSTOM = 'custom';
const ACCENT_MAP = {
    [ACCENT_CUSTOM]: createCustomAccent(DEFAULT_CUSTOM_ACCENT_COLOR),
    [ACCENT_PURPLE]: accentPurple,
    [ACCENT_BLUE]: accentBlue,
    [ACCENT_RED]: accentRed,
    [ACCENT_GRAY]: accentGray,
    [ACCENT_RAINBOW]: accentRainbow,
    [ACCENT_ORANGE]: accentOrange
};
const ACCENT_SEED_COLORS = {
    [ACCENT_RED]: '#ff4c4c',
    [ACCENT_ORANGE]: '#ff6b35',
    [ACCENT_PURPLE]: '#6750a4',
    [ACCENT_BLUE]: '#00639b',
    [ACCENT_GRAY]: '#79747e',
    [ACCENT_RAINBOW]: '#9c27b0'
};
const ACCENT_DEFAULT = ACCENT_RED;

const GUI_LUMEN = 'lumen';
const GUI_ONYX = 'onyx';
const GUI_HEARTH = 'hearth';
// Auto is a storage/UI preference only. Theme instances always contain a concrete GUI id.
const GUI_AUTO = 'auto';
const GUI_MAP = {
    [GUI_LUMEN]: guiLumen,
    [GUI_ONYX]: guiOnyx,
    [GUI_HEARTH]: guiHearth
};
const GUI_DEFAULT = GUI_LUMEN;

const BLOCKS_THREE = 'three';
const BLOCKS_DARK = 'dark';
const BLOCKS_HIGH_CONTRAST = 'high-contrast';
const BLOCKS_CUSTOM = 'custom';
const BLOCKS_DEFAULT = BLOCKS_THREE;
const defaultBlockColors = blocksThree.blockColors;
const BLOCKS_MAP = {
    [BLOCKS_THREE]: {
        blocksMediaFolder: 'blocks-media/default',
        colors: blocksThree.blockColors,
        extensions: blocksThree.extensions,
        customExtensionColors: {},
        useForStage: true
    },
    [BLOCKS_HIGH_CONTRAST]: {
        blocksMediaFolder: 'blocks-media/high-contrast',
        colors: defaultsDeep({}, blocksHighContrast.blockColors, defaultBlockColors),
        extensions: blocksHighContrast.extensions,
        customExtensionColors: blocksHighContrast.customExtensionColors,
        useForStage: true
    },
    [BLOCKS_DARK]: {
        blocksMediaFolder: 'blocks-media/default',
        colors: defaultsDeep({}, blocksDark.blockColors, defaultBlockColors),
        extensions: blocksDark.extensions,
        customExtensionColors: blocksDark.customExtensionColors,
        useForStage: false
    },
    [BLOCKS_CUSTOM]: {
        // to be filled by editor-theme3 addon
        blocksMediaFolder: 'blocks-media/default',
        colors: blocksThree.blockColors,
        extensions: {},
        customExtensionColors: {},
        useForStage: false
    }
};

let themeObjectsCreated = 0;

class Theme {
    constructor (accent, gui, blocks, customAccent) {
        // These values are immutable. Accent fields remain readable for addon compatibility,
        // but GUI and block token resolution no longer consults them.
        Object.defineProperties(this, {
            id: {
                enumerable: true,
                value: ++themeObjectsCreated
            },
            accent: {
                enumerable: true,
                value: Object.prototype.hasOwnProperty.call(ACCENT_MAP, accent) ? accent : ACCENT_DEFAULT
            },
            gui: {
                enumerable: true,
                value: Object.prototype.hasOwnProperty.call(GUI_MAP, gui) ? gui : GUI_DEFAULT
            },
            customAccent: {
                enumerable: true,
                value: normalizeAccentColor(customAccent) || DEFAULT_CUSTOM_ACCENT_COLOR
            },
            blocks: {
                enumerable: true,
                value: Object.prototype.hasOwnProperty.call(BLOCKS_MAP, blocks) ? blocks : BLOCKS_DEFAULT
            }
        });
    }

    static lumen = new Theme(ACCENT_DEFAULT, GUI_LUMEN, BLOCKS_DEFAULT);
    static onyx = new Theme(ACCENT_BLUE, GUI_ONYX, BLOCKS_DEFAULT);
    static highContrast = new Theme(ACCENT_DEFAULT, GUI_DEFAULT, BLOCKS_HIGH_CONTRAST);
    static hearth = new Theme(ACCENT_ORANGE, GUI_HEARTH, BLOCKS_DEFAULT);

    set (what, to) {
        if (what === 'accent') {
            return new Theme(to, this.gui, this.blocks, this.customAccent);
        } else if (what === 'gui') {
            return new Theme(this.accent, to, this.blocks, this.customAccent);
        } else if (what === 'blocks') {
            return new Theme(this.accent, this.gui, to, this.customAccent);
        } else if (what === 'customAccent') {
            const color = normalizeAccentColor(to);
            return color ? new Theme(ACCENT_CUSTOM, this.gui, this.blocks, color) : this;
        }
        throw new Error(`Unknown theme property: ${what}`);
    }

    getBlocksMediaFolder () {
        return BLOCKS_MAP[this.blocks].blocksMediaFolder;
    }

    /**
     * @deprecated Accent selection is no longer part of token resolution.
     * @returns {object} the legacy accent palette, for addons that still read it
     */
    getAccentColors () {
        return this.accent === ACCENT_CUSTOM ? createCustomAccent(this.customAccent) : ACCENT_MAP[this.accent];
    }

    getGuiColors () {
        return defaultsDeep(
            {},
            GUI_MAP[this.gui].guiColors,
            guiLumen.guiColors
        );
    }

    getBlockColors () {
        return defaultsDeep(
            {},
            GUI_MAP[this.gui].blockColors,
            BLOCKS_MAP[this.blocks].colors
        );
    }

    getExtensions () {
        return BLOCKS_MAP[this.blocks].extensions;
    }

    isDark () {
        return this.getGuiColors()['color-scheme'] === 'dark';
    }

    getStageBlockColors () {
        if (BLOCKS_MAP[this.blocks].useForStage) {
            return this.getBlockColors();
        }
        return defaultsDeep(
            {},
            defaultBlockColors
        );
    }

    getCustomExtensionColors () {
        return BLOCKS_MAP[this.blocks].customExtensionColors;
    }
}

export {
    Theme,
    defaultBlockColors,

    ACCENT_RED,
    ACCENT_GRAY,
    ACCENT_PURPLE,
    ACCENT_BLUE,
    ACCENT_RAINBOW,
    ACCENT_ORANGE,
    ACCENT_CUSTOM,
    DEFAULT_CUSTOM_ACCENT_COLOR,
    normalizeAccentColor,
    ACCENT_SEED_COLORS,
    ACCENT_MAP,

    GUI_LUMEN,
    GUI_ONYX,
    GUI_HEARTH,
    GUI_AUTO,
    GUI_MAP,

    BLOCKS_THREE,
    BLOCKS_DARK,
    BLOCKS_HIGH_CONTRAST,
    BLOCKS_CUSTOM,
    BLOCKS_MAP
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
} from './uiContrast';
