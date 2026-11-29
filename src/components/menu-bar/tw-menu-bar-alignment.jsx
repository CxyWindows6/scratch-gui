import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';

import {MenuItem, SubmenuItem} from './menu-bar-menu.jsx';

import {openAlignmentMenu, closeAlignmentMenu, alignmentMenuOpen, closeSettingsMenu} from '../../reducers/menus.js';
import {setMenuBarAlignment} from '../../reducers/tw.js';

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

const AlignmentOption = ({value, selected, onClick}) => (
    <MenuItem
        selected={selected}
        onClick={onClick}
    >
        <FormattedMessage {...messages[value]} />
    </MenuItem>
);

AlignmentOption.propTypes = {
    selected: PropTypes.bool,
    onClick: PropTypes.func,
    value: PropTypes.string
};

const MenuBarAlignmentMenu = ({alignment, isOpen, isRtl, onChangeAlignment, onCloseMenu, onOpenMenu}) => (
    <SubmenuItem
        isRtl={isRtl}
        open={isOpen}
        onOpen={onOpenMenu}
        onClose={onCloseMenu}
        label={<FormattedMessage
            defaultMessage="Menu bar alignment"
            description="Label for menu bar alignment submenu"
            id="tw.menuBar.menuBarAlignment"
        />}
    >
        {OPTIONS.map(value => (
            <AlignmentOption
                key={value}
                value={value}
                selected={alignment === value}
                // eslint-disable-next-line react/jsx-no-bind
                onClick={() => onChangeAlignment(value)}
            />
        ))}
    </SubmenuItem>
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
            // ignore
        }
    },
    onOpenMenu: () => dispatch(openAlignmentMenu()),
    onCloseMenu: () => dispatch(closeAlignmentMenu())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(MenuBarAlignmentMenu);
