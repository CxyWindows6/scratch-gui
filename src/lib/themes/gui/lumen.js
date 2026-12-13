const guiColors = {
    /* CSS color-scheme keyword: only light/dark are valid; never rename with the gui key. */
    'color-scheme': 'light',
    'font-weight-normal': '400',
    'font-weight-medium': '500',
    'font-weight-bold': '700',

    /* Neutral paper ramp; separation comes from 1%-3% lightness layers, not hard borders. */
    'ui-primary': '#fcfcfb',
    'ui-secondary': '#f5f5f3',
    'ui-tertiary': '#f0f0ee',
    'ui-modal-overlay': 'rgba(11,11,10,0.45)',
    'ui-modal-background': '#fcfcfb',
    'ui-modal-foreground': '#30302e',
    'ui-modal-header-background': '#f5f5f3',
    'ui-modal-header-foreground': '#20201e',

    'ui-white': '#fcfcfb',
    'ui-white-dim': 'rgba(252,252,251,0.75)',
    'ui-white-transparent': 'rgba(252,252,251,0.25)',
    'ui-transparent': 'rgba(252,252,251,0)',

    'ui-black-transparent': 'rgba(32,32,30,0.03)',

    'text-primary': '#20201e',
    'text-primary-transparent': 'rgba(32,32,30,0.72)',

    'motion-primary': 'hsla(215, 100%, 65%, 1)', /* #4C97FF */
    'motion-primary-transparent': 'hsla(215, 100%, 65%, 0.9)', /* 90% transparent version of motion-primary */
    'motion-tertiary': 'hsla(215, 60%, 50%, 1)', /* #3373CC */

    'looks-secondary': 'hsla(260, 60%, 60%, 1)', /* #855CD6 */
    'looks-transparent': 'hsla(260, 60%, 60%, 0.35)', /* 35% transparent version of looks-secondary */
    'looks-light-transparent': 'hsla(260, 60%, 60%, 0.15)', /* 15% transparent version of looks-secondary */
    'looks-secondary-dark': 'hsla(260, 42%, 51%, 1)', /* #714EB6 */

    'red-primary': 'hsla(20, 100%, 55%, 1)', /* #FF661A */
    'red-tertiary': 'hsla(20, 100%, 45%, 1)', /* #E64D00 */

    'sound-primary': 'hsla(300, 53%, 60%, 1)', /* #CF63CF */
    'sound-tertiary': 'hsla(300, 48%, 50%, 1)', /* #BD42BD */

    'control-primary': 'hsla(38, 100%, 55%, 1)', /* #FFAB19 */

    'data-primary': 'hsla(30, 100%, 55%, 1)', /* #FF8C1A */

    'pen-primary': 'hsla(163, 85%, 40%, 1)', /* #0FBD8C */
    'pen-transparent': 'hsla(163, 85%, 40%, 0.25)', /* #0FBD8C */
    'pen-tertiary': 'hsla(163, 86%, 30%, 1)', /* #0B8E69 */

    'error-primary': 'hsla(30, 100%, 55%, 1)', /* #FF8C1A */
    'error-light': 'hsla(30, 100%, 70%, 1)', /* #FFB366 */
    'error-transparent': 'hsla(30, 100%, 55%, 0.25)', /* #FF8C1A */

    'extensions-primary': 'hsla(163, 85%, 40%, 1)', /* #0FBD8C */
    'extensions-tertiary': 'hsla(163, 85%, 30%, 1)', /* #0B8E69 */
    'extensions-transparent': 'hsla(163, 85%, 40%, 0.35)', /* 35% transparent version of extensions-primary */
    'extensions-light': 'hsla(163, 57%, 85%, 1)', /* opaque version of extensions-transparent, on a light bg */

    'drop-highlight': 'hsla(215, 100%, 77%, 1)', /* lighter than motion-primary */

    'menu-bar-background': 'var(--ui-secondary)',
    'menu-bar-background-image': 'none',
    'menu-bar-foreground': '#20201e',

    'assets-background': '#fcfcfb',

    'input-background': '#fcfcfb',

    'popover-background': '#fcfcfb',

    'shadow': 'rgba(11,11,10,0.10)',
    'shadow-drag': 'rgba(11,11,10,0.28)',
    'focus-ring': '#154c92',

    'badge-background': '#f5f5f3',
    'badge-border': 'rgba(32,32,30,0.03)',

    'fullscreen-background': '#fcfcfb',
    'fullscreen-accent': '#f5f5f3',

    'page-background': '#fcfcfb',
    'page-foreground': '#20201e',

    'project-title-inactive': 'rgba(32,32,30,0.02)',
    'project-title-hover': 'rgba(32,32,30,0.03)',

    'link-color': '#154c92',

    'filter-icon-black': 'none',
    'filter-icon-gray': 'grayscale(100%)',
    'filter-icon-white': 'none',

    'paint-ui-pane-border': 'var(--ui-black-transparent)',
    'paint-text-primary': 'var(--text-primary)',
    'paint-form-border': 'var(--ui-black-transparent)',
    'paint-looks-secondary': 'var(--looks-secondary)',
    'paint-looks-transparent': 'var(--looks-transparent)',
    'paint-input-background': 'var(--input-background)',
    'paint-popover-background': 'var(--popover-background)',
    'paint-filter-icon-gray': 'none'
};

const blockColors = {};

export {
    guiColors,
    blockColors
};
