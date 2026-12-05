import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';
import classNames from 'classnames';

import check from './check.svg';
import dropdownCaret from './dropdown-caret.svg';
import {MenuItem, Submenu} from '../menu/menu.jsx';

import {alignmentMenuOpen, closeAlignmentMenu, closeSettingsMenu, openAlignmentMenu}
    from '../../reducers/menus.js';
import {setMenuBarAlignment} from '../../reducers/tw.js';

import styles from './settings-menu.css';

const messages = defineMessages({
    left: {
        defaultMessage: 'Left',
        description: 'Menu bar alignment option: left',
        id: 'tw.menuBar.alignLeft'
    },
    center: {
        defaultMessage: 'Center',
        description: 'Menu bar alignment option: center',
        id: 'tw.menuBar.alignCenter'
    },
    right: {
        defaultMessage: 'Right',
        description: 'Menu bar alignment option: right',
        id: 'tw.menuBar.alignRight'
    }
});

const OPTIONS = ['left', 'center', 'right'];

const AlignmentMenuItem = ({value, isSelected, onClick}) => (
    <MenuItem onClick={onClick}>
        <div className={styles.option}>
            <img
                className={classNames(styles.check, {[styles.selected]: isSelected})}
                width={15}
                height={12}
                src={check}
                draggable={false}
            />
            <FormattedMessage {...messages[value]} />
        </div>
    </MenuItem>
);

AlignmentMenuItem.propTypes = {
    isSelected: PropTypes.bool,
    onClick: PropTypes.func,
    value: PropTypes.string
};

const MenuBarAlignmentMenu = ({alignment, isOpen, isRtl, onChangeAlignment, onCloseMenu, onOpenMenu}) => (
    <MenuItem expanded={isOpen}>
        <div
            className={styles.option}
            // eslint-disable-next-line react/jsx-no-bind
            onClick={isOpen ? onCloseMenu : onOpenMenu}
        >
            <span className={styles.submenuLabel}>
                <FormattedMessage
                    defaultMessage="Menu bar alignment"
                    description="Label for menu bar alignment submenu"
                    id="tw.menuBar.menuBarAlignment"
                />
            </span>
            <img
                className={styles.expandCaret}
                src={dropdownCaret}
                draggable={false}
            />
        </div>
        <Submenu place={isRtl ? 'left' : 'right'}>
            {OPTIONS.map(value => (
                <AlignmentMenuItem
                    key={value}
                    value={value}
                    isSelected={alignment === value}
                    // eslint-disable-next-line react/jsx-no-bind
                    onClick={() => onChangeAlignment(value)}
                />
            ))}
        </Submenu>
    </MenuItem>
);

MenuBarAlignmentMenu.propTypes = {
    alignment: PropTypes.string,
    isOpen: PropTypes.bool,
    isRtl: PropTypes.bool,
    onChangeAlignment: PropTypes.func,
    onCloseMenu: PropTypes.func,
    onOpenMenu: PropTypes.func
};

const mapStateToProps = state => ({
    alignment: state.scratchGui.tw.menuBarAlignment,
    isOpen: alignmentMenuOpen(state),
    isRtl: state.locales.isRtl
});

const mapDispatchToProps = dispatch => ({
    onChangeAlignment: alignment => {
        dispatch(setMenuBarAlignment(alignment));
        dispatch(closeSettingsMenu());
        try {
            localStorage.setItem('tw:menuBarAlignment', alignment);
        } catch (e) {
            // Storage may be unavailable; the session keeps the in-memory choice.
        }
    },
    onCloseMenu: () => dispatch(closeAlignmentMenu()),
    onOpenMenu: () => dispatch(openAlignmentMenu())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(MenuBarAlignmentMenu);
