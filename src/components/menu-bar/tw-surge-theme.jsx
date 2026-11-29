import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';

import {MenuItem, SubmenuItem} from './menu-bar-menu.jsx';
import {GUI_LIGHT, GUI_DARK, GUI_MIDNIGHT, GUI_EMBER, Theme} from '../../lib/themes';
import {closeSettingsMenu, guiThemeMenuOpen, openGuiThemeMenu, closeGuiThemeMenu} from '../../reducers/menus';
import {setTheme} from '../../reducers/theme';
import {persistTheme} from '../../lib/themes/themePersistance';
import lightIcon from './tw-sun.svg';
import darkIcon from './tw-moon.svg';
import midnightIcon from './tw-midnight.svg';
import eveningIcon from './tw-evening.svg';

const messages = defineMessages({
    [GUI_LIGHT]: {defaultMessage: 'Light', description: 'Name of the light GUI theme.', id: 'tw.guiTheme.light'},
    [GUI_DARK]: {defaultMessage: 'Dark', description: 'Name of the dark GUI theme.', id: 'tw.guiTheme.dark'},
    [GUI_MIDNIGHT]: {
        defaultMessage: 'Midnight', description: 'Name of the midnight GUI theme.', id: 'tw.guiTheme.midnight'
    },
    [GUI_EMBER]: {defaultMessage: 'Evening', description: 'Name of the evening GUI theme.', id: 'tw.guiTheme.ember'}
});
const icons = {[GUI_LIGHT]: lightIcon, [GUI_DARK]: darkIcon, [GUI_MIDNIGHT]: midnightIcon, [GUI_EMBER]: eveningIcon};
const ThemeIcon = ({id}) => (<img
    src={icons[id]}
    width={24}
    height={24}
    alt=""
    draggable={false}
/>);
ThemeIcon.propTypes = {id: PropTypes.string};

const SurgeThemeMenu = ({isOpen, isRtl, onChangeTheme, onCloseMenu, onOpenMenu, theme}) => (
    <SubmenuItem
        open={isOpen}
        isRtl={isRtl}
        onOpen={onOpenMenu}
        onClose={onCloseMenu}
        icon={<ThemeIcon id={theme.gui} />}
        label={<FormattedMessage
            defaultMessage="Theme"
            description="Label for menu to choose GUI theme, eg. light, dark, or midnight."
            id="tw.menuBar.guiTheme"
        />}
    >
        {[GUI_LIGHT, GUI_DARK, GUI_MIDNIGHT, GUI_EMBER].map(id => (
            <MenuItem
                key={id}
                selected={theme.gui === id}
                // eslint-disable-next-line react/jsx-no-bind
                onClick={() => onChangeTheme(theme.set('gui', id))}
            >
                <ThemeIcon id={id} />
                <FormattedMessage {...messages[id]} />
            </MenuItem>
        ))}
    </SubmenuItem>
);
SurgeThemeMenu.propTypes = {
    isOpen: PropTypes.bool,
    isRtl: PropTypes.bool,
    onChangeTheme: PropTypes.func,
    onCloseMenu: PropTypes.func,
    onOpenMenu: PropTypes.func,
    theme: PropTypes.instanceOf(Theme)
};

export default connect(state => ({
    isOpen: guiThemeMenuOpen(state),
    isRtl: state.locales.isRtl,
    theme: state.scratchGui.theme.theme
}), dispatch => ({
    onChangeTheme: theme => {
        dispatch(setTheme(theme));
        dispatch(closeSettingsMenu());
        persistTheme(theme);
    },
    onOpenMenu: () => dispatch(openGuiThemeMenu()),
    onCloseMenu: () => dispatch(closeGuiThemeMenu())
}))(SurgeThemeMenu);
