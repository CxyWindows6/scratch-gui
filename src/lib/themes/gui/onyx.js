const guiColors = {
    /* CSS color-scheme keyword: only light/dark are valid; never rename with the gui key. */
    'color-scheme': 'dark',
    'font-weight-normal': '360',
    'font-weight-medium': '460',
    'font-weight-bold': '660',

    /* A: neutral dark ramp with 1%-3% lightness layers and a restrained blue accent. */
    'ui-primary': '#0b0b0a',
    'ui-secondary': '#151515',
    'ui-tertiary': '#1a1a19',

    'ui-modal-overlay': 'rgba(11,11,10,0.58)',
    'ui-modal-background': '#20201e',
    'ui-modal-foreground': '#f5f5f3',
    'ui-modal-header-background': '#1a1a19',
    'ui-modal-header-foreground': '#fcfcfb',

    'ui-white': '#0b0b0a',
    'ui-white-dim': 'rgba(245,245,243,0.75)',
    'ui-white-transparent': 'rgba(245,245,243,0.25)',
    'ui-transparent': 'rgba(245,245,243,0)',

    'ui-black-transparent': 'rgba(245,245,243,0.03)',

    'text-primary': '#f5f5f3',
    'text-primary-transparent': 'rgba(245,245,243,0.70)',

    'looks-secondary': '#73a7ff',
    'looks-transparent': 'rgba(115,167,255,0.35)',
    'looks-light-transparent': 'rgba(115,167,255,0.15)',
    'looks-secondary-dark': '#4c86d9',

    'menu-bar-background': '#151515',
    'menu-bar-background-image': 'none',
    'menu-bar-foreground': '#f5f5f3',

    'assets-background': '#0b0b0a',

    'input-background': '#151515',

    'popover-background': '#20201e',

    'shadow': 'rgba(11,11,10,0.35)',
    'shadow-drag': 'rgba(11,11,10,0.55)',
    'focus-ring': '#9bc7ff',

    'badge-background': '#151515',
    'badge-border': 'rgba(245,245,243,0.03)',

    'fullscreen-background': '#0b0b0a',
    'fullscreen-accent': '#0b0b0a',

    'page-background': '#0b0b0a',
    'page-foreground': '#f5f5f3',

    'project-title-inactive': 'var(--ui-secondary)',
    'project-title-hover': 'rgba(245,245,243,0.03)',

    'link-color': '#8bbcff',

    'filter-icon-black': 'invert(100%)',
    'filter-icon-gray': 'grayscale(100%) brightness(1.7)',
    'filter-icon-white': 'brightness(0) invert(100%)',

    'paint-filter-icon-gray': 'brightness(1.7)'
};

const blockColors = {
    insertionMarker: '#f5f5f3',
    workspace: '#151515',
    toolboxSelected: '#1a1a19',
    toolboxText: '#f5f5f3',
    toolbox: '#0b0b0a',
    flyout: '#0b0b0a',
    scrollbar: '#3a3a38',
    valueReportBackground: '#151515',
    valueReportBorder: 'rgba(245,245,243,0.03)',
    valueReportForeground: '#f5f5f3',
    contextMenuBackground: '#151515',
    contextMenuBorder: 'rgba(245,245,243,0.03)',
    contextMenuForeground: '#f5f5f3',
    contextMenuActiveBackground: '#20201e',
    contextMenuDisabledForeground: 'rgba(245,245,243,0.45)',
    flyoutLabelColor: '#f5f5f3',
    checkboxInactiveBackground: '#1a1a19',
    checkboxInactiveBorder: 'rgba(245,245,243,0.03)',
    buttonBorder: 'rgba(245,245,243,0.03)',
    buttonActiveBackground: '#151515',
    buttonForeground: '#f5f5f3',
    zoomIconFilter: 'invert(100%)',
    gridColor: '#20201e'
};

export {
    guiColors,
    blockColors
};
