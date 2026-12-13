const OPEN_WORKSPACE_PAGE = 'scratch-gui/workspace-page/OPEN_WORKSPACE_PAGE';
const CLOSE_WORKSPACE_PAGE = 'scratch-gui/workspace-page/CLOSE_WORKSPACE_PAGE';
const SET_SETTINGS_SECTION = 'scratch-gui/workspace-page/SET_SETTINGS_SECTION';
const SET_INITIAL_TAB = 'scratch-gui/workspace-page/SET_INITIAL_TAB';
const CLEAR_INITIAL_TAB = 'scratch-gui/workspace-page/CLEAR_INITIAL_TAB';

const WORKSPACE_PAGE = {
    EDITOR: 'editor',
    SETTINGS: 'settings',
    ADDONS: 'addons'
};

const SETTINGS_SECTION = {
    LANGUAGE: 'language',
    THEME: 'theme',
    BLOCKS: 'blocks',
    ADVANCED: 'advanced'
};

const initialState = {
    activePage: WORKSPACE_PAGE.EDITOR,
    settingsSection: SETTINGS_SECTION.LANGUAGE,
    addonFocusId: null,
    initialTab: null
};

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case OPEN_WORKSPACE_PAGE:
        return Object.assign({}, state, {
            activePage: action.page,
            settingsSection: action.section || state.settingsSection,
            addonFocusId: action.addonFocusId || null
        });
    case CLOSE_WORKSPACE_PAGE:
        return Object.assign({}, state, {
            activePage: WORKSPACE_PAGE.EDITOR,
            addonFocusId: null
        });
    case SET_SETTINGS_SECTION:
        return Object.assign({}, state, {
            settingsSection: action.section
        });
    case SET_INITIAL_TAB:
        return Object.assign({}, state, {
            initialTab: action.tabIndex
        });
    case CLEAR_INITIAL_TAB:
        return Object.assign({}, state, {
            initialTab: null
        });
    default:
        return state;
    }
};

const openWorkspacePage = (page, options = {}) => ({
    type: OPEN_WORKSPACE_PAGE,
    page,
    section: options.section,
    addonFocusId: options.addonFocusId
});
const closeWorkspacePage = () => ({type: CLOSE_WORKSPACE_PAGE});
const setSettingsSection = section => ({type: SET_SETTINGS_SECTION, section});
const setInitialTab = tabIndex => ({type: SET_INITIAL_TAB, tabIndex});
const clearInitialTab = () => ({type: CLEAR_INITIAL_TAB});

export {
    reducer as default,
    initialState as workspacePageInitialState,
    openWorkspacePage,
    closeWorkspacePage,
    setSettingsSection,
    setInitialTab,
    clearInitialTab,
    WORKSPACE_PAGE,
    SETTINGS_SECTION
};
