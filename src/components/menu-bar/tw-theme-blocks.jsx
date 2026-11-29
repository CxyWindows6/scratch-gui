import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';

import {MenuItem, SubmenuItem} from './menu-bar-menu.jsx';
import customIcon from './tw-blocks-custom.svg';
import styles from './settings-menu.css';

import {BLOCKS_CUSTOM, BLOCKS_DARK, BLOCKS_HIGH_CONTRAST, BLOCKS_THREE, Theme} from '../../lib/themes/index.js';
import {openBlocksThemeMenu, closeBlocksThemeMenu, blocksThemeMenuOpen,
    closeSettingsMenu} from '../../reducers/menus.js';
import {setTheme} from '../../reducers/theme.js';
import {persistTheme} from '../../lib/themes/themePersistance.js';
import threeIcon from './tw-blocks-three.svg';
import highContrastIcon from './tw-blocks-high-contrast.svg';
import darkIcon from './tw-blocks-dark.svg';

const options = defineMessages({
    [BLOCKS_THREE]: {
        defaultMessage: 'Original',
        description: 'Name of normal Scratch block colors.',
        id: 'tw.blockColors.three'
    },
    [BLOCKS_HIGH_CONTRAST]: {
        defaultMessage: 'High Contrast',
        description: 'Name of the high contrast block colors.',
        id: 'tw.blockColors.highContrast'
    },
    [BLOCKS_DARK]: {
        defaultMessage: 'Dark (Beta)',
        description: 'Name of the dark block colors',
        id: 'tw.blockColors.dark'
    },
    [BLOCKS_CUSTOM]: {
        defaultMessage: 'Customize in Addon Settings',
        description: 'Link in block color list to open addon settings for more customization',
        id: 'tw.blockColors.custom'
    }
});

const icons = {
    [BLOCKS_THREE]: threeIcon,
    [BLOCKS_HIGH_CONTRAST]: highContrastIcon,
    [BLOCKS_DARK]: darkIcon
};

const ThemeIcon = ({id}) => (
    <img
        src={id === BLOCKS_CUSTOM ? customIcon : icons[id]}
        alt=""
        draggable={false}
        width={24}
        height={24}
    />
);
ThemeIcon.propTypes = {id: PropTypes.string};

const BlocksThemeMenu = ({isOpen, isRtl, onChangeTheme, onCloseMenu, onOpenCustomSettings, onOpenMenu, theme}) => (
    <SubmenuItem
        isRtl={isRtl}
        open={isOpen}
        onOpen={onOpenMenu}
        onClose={onCloseMenu}
        icon={<ThemeIcon id={theme.blocks} />}
        label={<FormattedMessage
            defaultMessage="Block Colors"
            description="Label for to choose what color blocks should be, eg. original or high contrast"
            id="tw.menuBar.blockColors"
        />}
    >
        {[
            BLOCKS_THREE, BLOCKS_HIGH_CONTRAST, BLOCKS_DARK,
            ...(onOpenCustomSettings ? [BLOCKS_CUSTOM] : [])
        ].map(id => (
            <MenuItem
                key={id}
                selected={id === theme.blocks}
                disabled={id !== BLOCKS_CUSTOM && theme.blocks === BLOCKS_CUSTOM}
                // eslint-disable-next-line react/jsx-no-bind
                onClick={id === BLOCKS_CUSTOM ? onOpenCustomSettings : () => onChangeTheme(theme.set('blocks', id))}
            >
                <ThemeIcon id={id} />
                <FormattedMessage {...options[id]} />
                {id === BLOCKS_CUSTOM && <span
                    className={styles.openLink}
                    aria-hidden="true"
                >{'↗'}</span>}
            </MenuItem>
        ))}
    </SubmenuItem>
);

BlocksThemeMenu.propTypes = {
    isOpen: PropTypes.bool,
    isRtl: PropTypes.bool,
    onChangeTheme: PropTypes.func,
    onCloseMenu: PropTypes.func,
    onOpenCustomSettings: PropTypes.func,
    onOpenMenu: PropTypes.func,
    theme: PropTypes.instanceOf(Theme)
};

const mapStateToProps = state => ({
    isOpen: blocksThemeMenuOpen(state),
    isRtl: state.locales.isRtl,
    theme: state.scratchGui.theme.theme
});

const mapDispatchToProps = dispatch => ({
    onChangeTheme: theme => {
        dispatch(setTheme(theme));
        dispatch(closeSettingsMenu());
        persistTheme(theme);
    },
    onOpenMenu: () => dispatch(openBlocksThemeMenu()),
    onCloseMenu: () => dispatch(closeBlocksThemeMenu())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(BlocksThemeMenu);
