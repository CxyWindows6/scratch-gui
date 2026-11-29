import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage} from 'react-intl';
import {connect} from 'react-redux';
import locales from '@turbowarp/scratch-l10n';

import {MenuItem, SubmenuItem} from './menu-bar-menu.jsx';

import {openLanguageMenu, closeLanguageMenu, languageMenuOpen} from '../../reducers/menus.js';
import {selectLocale} from '../../reducers/locales.js';

import styles from './settings-menu.css';

const LanguageMenu = ({currentLocale, isRtl, menuOpen, onChangeLanguage, onRequestClose, onRequestOpen}) => (
    <SubmenuItem
        isRtl={isRtl}
        open={menuOpen}
        onOpen={onRequestOpen}
        onClose={onRequestClose}
        label={<FormattedMessage
            defaultMessage="Language"
            description="Language sub-menu"
            id="gui.menuBar.language"
        />}
    >
        {Object.keys(locales).filter(locale => ['en', 'zh-cn', 'zh-tw'].includes(locale))
            .map(locale => (
                <MenuItem
                    key={locale}
                    selected={currentLocale === locale}
                    className={styles.languageMenuItem}
                    // eslint-disable-next-line react/jsx-no-bind
                    onClick={() => onChangeLanguage(locale)}
                >
                    {locales[locale].name}
                </MenuItem>
            ))}
    </SubmenuItem>
);

LanguageMenu.propTypes = {
    currentLocale: PropTypes.string,
    isRtl: PropTypes.bool,
    menuOpen: PropTypes.bool,
    onChangeLanguage: PropTypes.func,
    onRequestClose: PropTypes.func,
    onRequestOpen: PropTypes.func
};

const mapStateToProps = state => ({
    currentLocale: state.locales.locale,
    menuOpen: languageMenuOpen(state),
    isRtl: state.locales.isRtl,
    messagesByLocale: state.locales.messagesByLocale
});

const mapDispatchToProps = (dispatch, ownProps) => ({
    onChangeLanguage: locale => {
        dispatch(selectLocale(locale));
        ownProps.onRequestCloseSettings();
    },
    onRequestOpen: () => dispatch(openLanguageMenu()),
    onRequestClose: () => dispatch(closeLanguageMenu())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(LanguageMenu);
