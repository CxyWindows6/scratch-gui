import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';

import check from './check.svg';
import dropdownCaret from './dropdown-caret.svg';
import {MenuItem, Submenu} from '../menu/menu.jsx';
import {GUI_DARK, GUI_EMBER, GUI_LIGHT, GUI_MIDNIGHT, Theme} from '../../lib/themes/index.js';
import {closeGuiThemeMenu, closeSettingsMenu, guiThemeMenuOpen, openGuiThemeMenu}
    from '../../reducers/menus';
import {setTheme} from '../../reducers/theme';
import {persistTheme} from '../../lib/themes/themePersistance';

import styles from './settings-menu.css';

import lightIcon from './tw-sun.svg';
import darkIcon from './tw-moon.svg';
import midnightIcon from './tw-midnight.svg';
import eveningIcon from './tw-evening.svg';

const options = defineMessages({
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

const GuiThemeMenuItem = ({id, isSelected, onClick}) => (
    <MenuItem onClick={onClick}>
        <div className={styles.option}>
            <img
                width={15}
                height={12}
                className={classNames(styles.check, {[styles.selected]: isSelected})}
                src={check}
                draggable={false}
            />
            <ThemeIcon id={id} />
            <FormattedMessage {...options[id]} />
        </div>
    </MenuItem>
);
GuiThemeMenuItem.propTypes = {
    id: PropTypes.string,
    isSelected: PropTypes.bool,
    onClick: PropTypes.func
};

const SurgeThemeMenu = ({isOpen, isRtl, onChangeTheme, onCloseMenu, onOpenMenu, theme}) => (
    <MenuItem expanded={isOpen}>
        <div
            className={styles.option}
            // eslint-disable-next-line react/jsx-no-bind
            onClick={isOpen ? onCloseMenu : onOpenMenu}
        >
            <ThemeIcon id={theme.gui} />
            <span className={styles.submenuLabel}>
                <FormattedMessage
                    defaultMessage="Theme"
                    description="Label for menu to choose GUI theme, eg. light, dark, or midnight."
                    id="tw.menuBar.guiTheme"
                />
            </span>
            <img
                className={styles.expandCaret}
                src={dropdownCaret}
                draggable={false}
            />
        </div>
        <Submenu place={isRtl ? 'left' : 'right'}>
            {[GUI_LIGHT, GUI_DARK, GUI_MIDNIGHT, GUI_EMBER].map(id => (
                <GuiThemeMenuItem
                    key={id}
                    id={id}
                    isSelected={theme.gui === id}
                    // eslint-disable-next-line react/jsx-no-bind
                    onClick={() => onChangeTheme(theme.set('gui', id))}
                />
            ))}
        </Submenu>
    </MenuItem>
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
