import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage} from 'react-intl';

import MenuBarMenu, {Dropdown, MenuButton} from './menu-bar-menu.jsx';

import LanguageMenu from './language-menu.jsx';
import TWAccentThemeMenu from './tw-theme-accent.jsx';
import TWBlocksThemeMenu from './tw-theme-blocks.jsx';
import TWSurgeThemeMenu from './tw-surge-theme.jsx';
import TWDesktopSettings from './tw-desktop-settings.jsx';
import TWMenuBarAlignmentMenu from './tw-menu-bar-alignment.jsx';

import menuBarStyles from './menu-bar.css';
import styles from './settings-menu.css';

const SettingsMenu = ({
    canChangeLanguage,
    canChangeTheme,
    isRtl,
    onClickDesktopSettings,
    onOpenCustomSettings,
    onRequestClose,
    onRequestOpen,
    settingsMenuOpen
}) => (
    <Dropdown
        open={settingsMenuOpen}
        place={isRtl ? 'left' : 'right'}
        onOpen={onRequestOpen}
        onClose={onRequestClose}
    >
        <MenuButton
            icon="settings"
            className={menuBarStyles.menuBarItem}
        >
            <span className={styles.dropdownLabel}>
                <FormattedMessage
                    defaultMessage="设置"
                    description="Settings menu"
                    id="gui.menuBar.settings"
                />
            </span>
        </MenuButton>
        <MenuBarMenu place={isRtl ? 'left' : 'right'}>
            {canChangeLanguage && <LanguageMenu onRequestCloseSettings={onRequestClose} />}
            {canChangeTheme && (
                <React.Fragment>
                    <TWSurgeThemeMenu />
                    <TWBlocksThemeMenu onOpenCustomSettings={onOpenCustomSettings} />
                    <TWAccentThemeMenu />
                    <TWMenuBarAlignmentMenu />
                </React.Fragment>
            )}
            {onClickDesktopSettings && <TWDesktopSettings onClick={onClickDesktopSettings} />}
        </MenuBarMenu>
    </Dropdown>
);

SettingsMenu.propTypes = {
    canChangeLanguage: PropTypes.bool,
    canChangeTheme: PropTypes.bool,
    isRtl: PropTypes.bool,
    onClickDesktopSettings: PropTypes.func,
    onOpenCustomSettings: PropTypes.func,
    onRequestClose: PropTypes.func,
    onRequestOpen: PropTypes.func,
    settingsMenuOpen: PropTypes.bool
};

export default SettingsMenu;
