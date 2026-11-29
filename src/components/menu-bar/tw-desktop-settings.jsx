import React from 'react';
import PropTypes from 'prop-types';
import {FormattedMessage} from 'react-intl';

import {MenuIcon, MenuItem} from './menu-bar-menu.jsx';

const TWDesktopSettings = props => (
    <MenuItem
        onClick={props.onClick}
    >
        <MenuIcon name="desktop_windows" />
        <FormattedMessage
            defaultMessage="Desktop Settings"
            description="Button in menu bar under settings to open desktop app settings"
            id="tw.menuBar.desktopSettings"
        />
    </MenuItem>
);

TWDesktopSettings.propTypes = {
    onClick: PropTypes.func
};

export default TWDesktopSettings;
