import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';

import check from './check.svg';
import dropdownCaret from './dropdown-caret.svg';
import {MenuItem, Submenu} from '../menu/menu.jsx';
import {GUI_AUTO, GUI_HEARTH, GUI_LUMEN, GUI_ONYX, Theme} from '../../lib/themes/index.js';
import {closeGuiThemeMenu, closeSettingsMenu, guiThemeMenuOpen, openGuiThemeMenu}
    from '../../reducers/menus';
import {setTheme} from '../../reducers/theme';
import {detectGuiTheme, persistTheme, resolveGuiTheme} from '../../lib/themes/themePersistance';

import styles from './settings-menu.css';

import lightIcon from './tw-sun.svg';
import darkIcon from './tw-moon.svg';
import eveningIcon from './tw-evening.svg';

const options = defineMessages({
    [GUI_AUTO]: {
        defaultMessage: 'Auto',
        description: 'Follow the system light or dark color scheme.',
        id: 'tw.guiTheme.auto'
    },
    [GUI_LUMEN]: {
        defaultMessage: 'Lumen',
        description: 'Name of the lumen GUI theme.',
        id: 'tw.guiTheme.lumen'
    },
    [GUI_ONYX]: {
        defaultMessage: 'A — Cold gray',
        description: 'Name of the A cold-gray GUI theme.',
        id: 'tw.guiTheme.onyx'
    },
    [GUI_HEARTH]: {
        defaultMessage: 'B — Warm orange',
        description: 'Name of the B warm-orange GUI theme.',
        id: 'tw.guiTheme.hearth'
    }
});

const icons = {
    [GUI_AUTO]: darkIcon,
    [GUI_LUMEN]: lightIcon,
    [GUI_ONYX]: darkIcon,
    [GUI_HEARTH]: eveningIcon
};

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

const SurgeThemeMenu = ({isOpen, isRtl, onChangeTheme, onCloseMenu, onOpenMenu, theme}) => {
    const selectedGui = detectGuiTheme();
    return (
        <MenuItem expanded={isOpen}>
            <div
                className={styles.option}
                // eslint-disable-next-line react/jsx-no-bind
                onClick={isOpen ? onCloseMenu : onOpenMenu}
            >
                <ThemeIcon id={selectedGui} />
                <span className={styles.submenuLabel}>
                    <FormattedMessage
                        defaultMessage="Theme"
                        description="Label for choosing Auto, Lumen, A cold-gray, or B warm-orange."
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
                {[GUI_AUTO, GUI_LUMEN, GUI_ONYX, GUI_HEARTH].map(id => (
                    <GuiThemeMenuItem
                        key={id}
                        id={id}
                        isSelected={selectedGui === id}
                        // eslint-disable-next-line react/jsx-no-bind
                        onClick={() => {
                            const nextTheme = id === GUI_AUTO ?
                                resolveGuiTheme(id).set('blocks', theme.blocks) : theme.set('gui', id);
                            onChangeTheme(nextTheme, id);
                        }}
                    />
                ))}
            </Submenu>
        </MenuItem>
    );
};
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
    onChangeTheme: (theme, gui) => {
        dispatch(setTheme(theme));
        dispatch(closeSettingsMenu());
        persistTheme(theme, gui);
    },
    onOpenMenu: () => dispatch(openGuiThemeMenu()),
    onCloseMenu: () => dispatch(closeGuiThemeMenu())
}))(SurgeThemeMenu);
