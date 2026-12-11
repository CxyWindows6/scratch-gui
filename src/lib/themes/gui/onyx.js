const guiColors = {
    /* CSS color-scheme keyword: only light/dark are valid; never rename with the gui key. */
    'color-scheme': 'dark',

    /* Slate dark-paper ramp (claude-design warm grays, dark side). */
    'ui-primary': '#141413',
    'ui-secondary': '#1f1e1d',
    'ui-tertiary': '#30302e',

    'ui-modal-overlay': '#333333aa',
    'ui-modal-background': '#1f1e1d',
    'ui-modal-foreground': '#d8d8d2',
    'ui-modal-header-background': '#262624',
    'ui-modal-header-foreground': '#faf9f5',

    'ui-white': '#141413',

    'ui-black-transparent': '#ffffff26',

    'text-primary': '#faf9f5',
    'text-primary-transparent': '#faf9f5b3',

    'menu-bar-background': '#1f1e1d',
    'menu-bar-foreground': '#ffffff',

    'assets-background': '#111111',

    'input-background': '#1e1e1e',

    'popover-background': '#1e1e1e',

    'shadow': 'rgba(0,0,0,0.25)',
    'shadow-drag': 'rgba(0,0,0,0.45)',
    'focus-ring': '#90c3f6',

    'badge-background': '#1c1c1c',
    'badge-border': '#3d3d3d',

    'fullscreen-background': '#111111',
    'fullscreen-accent': '#111111',

    'page-background': '#111111',
    'page-foreground': '#eeeeee',

    'project-title-inactive': 'var(--ui-secondary)',
    'project-title-hover': '#ffffff3f',

    'link-color': '#44aaff',

    'filter-icon-black': 'invert(100%)',
    'filter-icon-gray': 'grayscale(100%) brightness(1.7)',
    'filter-icon-white': 'brightness(0) invert(100%)',

    'paint-filter-icon-gray': 'brightness(1.7)'
};

const blockColors = {
    insertionMarker: '#cccccc',
    workspace: '#1e1e1e',
    toolboxSelected: '#1e1e1e',
    toolboxText: '#cccccc',
    toolbox: '#111111',
    flyout: '#111111',
    scrollbar: '#666666',
    valueReportBackground: '#1e1e1e',
    valueReportBorder: '#333333',
    valueReportForeground: '#eeeeee',
    contextMenuBackground: '#111111',
    contextMenuBorder: '#ffffff26',
    contextMenuForeground: '#eeeeee',
    contextMenuActiveBackground: '#2e2e2e',
    contextMenuDisabledForeground: '#666666',
    flyoutLabelColor: '#cccccc',
    checkboxInactiveBackground: '#222222',
    checkboxInactiveBorder: '#c8c8c8',
    buttonBorder: '#c6c6c6',
    buttonActiveBackground: '#222222',
    buttonForeground: '#cccccc',
    zoomIconFilter: 'invert(100%)',
    gridColor: '#484848'
};

export {
    guiColors,
    blockColors
};
