import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';
import bindAll from 'lodash.bindall';
import classNames from 'classnames';

import check from './check.svg';
import dropdownCaret from './dropdown-caret.svg';
import {MenuItem, Submenu} from '../menu/menu.jsx';
import CustomColorDialog from './tw-custom-color-dialog.jsx';

import {ACCENT_BLUE, ACCENT_CUSTOM, ACCENT_GRAY, ACCENT_MAP, ACCENT_ORANGE, ACCENT_PURPLE,
    ACCENT_RAINBOW, ACCENT_RED, DEFAULT_CUSTOM_ACCENT_COLOR, Theme}
    from '../../lib/themes/index.js';
import {accentMenuOpen, closeAccentMenu, closeSettingsMenu, openAccentMenu}
    from '../../reducers/menus.js';
import {setTheme} from '../../reducers/theme.js';
import {persistTheme} from '../../lib/themes/themePersistance.js';

import styles from './settings-menu.css';

import rainbowIcon from './tw-accent-rainbow.svg';

const options = defineMessages({
    [ACCENT_RED]: {
        defaultMessage: 'Red',
        description: 'Name of the red color scheme, used by TurboWarp by default.',
        id: 'tw.accent.red'
    },
    [ACCENT_ORANGE]: {
        defaultMessage: 'Orange',
        description: 'Name of the orange color scheme.',
        id: 'tw.accent.orange'
    },
    [ACCENT_PURPLE]: {
        defaultMessage: 'Purple',
        description: 'Name of the purple color scheme. Matches modern Scratch.',
        id: 'tw.accent.purple'
    },
    [ACCENT_BLUE]: {
        defaultMessage: 'Blue',
        description: 'Name of the blue color scheme. Matches Scratch before the high contrast update.',
        id: 'tw.accent.blue'
    },
    [ACCENT_GRAY]: {
        defaultMessage: 'Gray',
        description: 'Name of the gray color scheme.',
        id: 'tw.accent.gray'
    },
    [ACCENT_RAINBOW]: {
        defaultMessage: 'Rainbow',
        description: 'Name of color scheme that uses a rainbow.',
        id: 'tw.accent.rainbow'
    }
});

const customColorMessages = defineMessages({
    custom: {
        defaultMessage: 'Custom…',
        description: 'Menu item that opens the dialog for choosing a custom theme colour',
        id: 'tw.accent.custom'
    }
});

const icons = {
    [ACCENT_RAINBOW]: rainbowIcon
};

const ColorIcon = props => (icons[props.id] ? (
    <img
        className={styles.accentIconOuter}
        src={icons[props.id]}
        draggable={false}
        // Image is decorative
        alt=""
    />
) : (
    <div
        className={styles.accentIconOuter}
        style={{
            // menu-bar-background is var(...), don't want to evaluate with the current values
            backgroundColor: props.id === ACCENT_CUSTOM ?
                props.color : ACCENT_MAP[props.id].guiColors['looks-secondary'],
            backgroundImage: props.id === ACCENT_CUSTOM ?
                'none' : ACCENT_MAP[props.id].guiColors['menu-bar-background-image']
        }}
    />
));

ColorIcon.propTypes = {
    color: PropTypes.string,
    id: PropTypes.string
};

const AccentMenuItem = props => (
    <MenuItem onClick={props.onClick}>
        <div className={styles.option}>
            <img
                className={classNames(styles.check, {[styles.selected]: props.isSelected})}
                width={15}
                height={12}
                src={check}
                draggable={false}
            />
            <ColorIcon
                color={props.color}
                id={props.id}
            />
            {props.id === ACCENT_CUSTOM ? (
                <FormattedMessage {...customColorMessages.custom} />
            ) : (
                <FormattedMessage {...options[props.id]} />
            )}
        </div>
    </MenuItem>
);

AccentMenuItem.propTypes = {
    color: PropTypes.string,
    id: PropTypes.string,
    isSelected: PropTypes.bool,
    onClick: PropTypes.func
};

class AccentThemeMenu extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleCloseCustomColor',
            'handleOpenCustomColor',
            'handleApplyCustomColor',
            'handleReset'
        ]);
        this.state = {customDialogOpen: false};
    }
    handleOpenCustomColor () {
        this.props.onCloseMenu();
        this.setState({customDialogOpen: true});
    }
    handleCloseCustomColor () {
        this.setState({customDialogOpen: false});
    }
    handleApplyCustomColor (color) {
        this.handleCloseCustomColor();
        this.props.onChangeTheme(this.props.theme.set('customAccent', color));
    }
    handleReset () {
        this.handleCloseCustomColor();
        const {gui, blocks} = this.props.theme;
        this.props.onChangeTheme(new Theme(ACCENT_ORANGE, gui, blocks, DEFAULT_CUSTOM_ACCENT_COLOR));
    }
    render () {
        const {isOpen, isRtl, onChangeTheme, onCloseMenu, onOpenMenu, theme} = this.props;
        return (
            <React.Fragment>
                <MenuItem expanded={isOpen}>
                    <div
                        className={styles.option}
                        // eslint-disable-next-line react/jsx-no-bind
                        onClick={isOpen ? onCloseMenu : onOpenMenu}
                    >
                        <ColorIcon
                            color={theme.customAccent}
                            id={theme.accent}
                        />
                        <span className={styles.submenuLabel}>
                            <FormattedMessage
                                defaultMessage="Accent"
                                // eslint-disable-next-line max-len
                                description="Label for menu to choose accent color (eg. TurboWarp's red, Scratch's purple)"
                                id="tw.menuBar.accent"
                            />
                        </span>
                        <img
                            className={styles.expandCaret}
                            src={dropdownCaret}
                            draggable={false}
                        />
                    </div>
                    <Submenu place={isRtl ? 'left' : 'right'}>
                        {Object.keys(options).map(id => (
                            <AccentMenuItem
                                key={id}
                                id={id}
                                isSelected={theme.accent === id}
                                // eslint-disable-next-line react/jsx-no-bind
                                onClick={() => onChangeTheme(theme.set('accent', id))}
                            />
                        ))}
                        <AccentMenuItem
                            color={theme.customAccent}
                            id={ACCENT_CUSTOM}
                            isSelected={theme.accent === ACCENT_CUSTOM}
                            onClick={this.handleOpenCustomColor}
                        />
                    </Submenu>
                </MenuItem>
                {this.state.customDialogOpen && (
                    <CustomColorDialog
                        color={theme.customAccent}
                        isCustomActive={theme.accent === ACCENT_CUSTOM}
                        onApply={this.handleApplyCustomColor}
                        onReset={this.handleReset}
                        onRequestClose={this.handleCloseCustomColor}
                        open
                    />
                )}
            </React.Fragment>
        );
    }
}

AccentThemeMenu.propTypes = {
    isOpen: PropTypes.bool,
    isRtl: PropTypes.bool,
    onChangeTheme: PropTypes.func,
    onCloseMenu: PropTypes.func,
    onOpenMenu: PropTypes.func,
    theme: PropTypes.instanceOf(Theme)
};

const mapStateToProps = state => ({
    isOpen: accentMenuOpen(state),
    isRtl: state.locales.isRtl,
    theme: state.scratchGui.theme.theme
});

const mapDispatchToProps = dispatch => ({
    onChangeTheme: theme => {
        dispatch(setTheme(theme));
        dispatch(closeSettingsMenu());
        persistTheme(theme);
    },
    onCloseMenu: () => dispatch(closeAccentMenu()),
    onOpenMenu: () => dispatch(openAccentMenu())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(AccentThemeMenu);
