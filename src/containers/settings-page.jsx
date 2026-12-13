import {connect} from 'react-redux';

import SettingsPage from '../components/settings-page/settings-page.jsx';
import {selectLocale} from '../reducers/locales';
import {setTheme} from '../reducers/theme';
import {
    closeWorkspacePage,
    openWorkspacePage,
    setSettingsSection,
    WORKSPACE_PAGE
} from '../reducers/workspace-page';
import {openExtensionLibrary} from '../reducers/modals';
import {persistTheme} from '../lib/themes/themePersistance';

const mapStateToProps = state => ({
    locale: state.locales.locale,
    section: state.scratchGui.workspacePage.settingsSection,
    theme: state.scratchGui.theme.theme
});

const mapDispatchToProps = dispatch => ({
    onChangeLocale: locale => dispatch(selectLocale(locale)),
    onChangeTheme: (theme, guiMode) => {
        dispatch(setTheme(theme));
        persistTheme(theme, guiMode);
    },
    onClosePage: () => dispatch(closeWorkspacePage()),
    onOpenAddonSettings: addonId => dispatch(openWorkspacePage(WORKSPACE_PAGE.ADDONS, {
        addonFocusId: addonId
    })),
    onOpenExtensionLibrary: () => dispatch(openExtensionLibrary()),
    onSetSettingsSection: section => dispatch(setSettingsSection(section))
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(SettingsPage);
