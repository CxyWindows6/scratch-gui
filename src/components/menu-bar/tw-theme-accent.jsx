import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';
import {connect} from 'react-redux';
import bindAll from 'lodash.bindall';

import {MenuItem, SubmenuItem} from './menu-bar-menu.jsx';
import CustomColorDialog from './tw-custom-color-dialog.jsx';

import {ACCENT_CUSTOM, ACCENT_BLUE, ACCENT_GRAY, ACCENT_MAP, ACCENT_ORANGE, ACCENT_PURPLE,
    ACCENT_RED, ACCENT_RAINBOW, DEFAULT_CUSTOM_ACCENT_COLOR, Theme} from '../../lib/themes/index.js';
import {openAccentMenu, closeAccentMenu, accentMenuOpen, closeSettingsMenu} from '../../reducers/menus.js';
import {setTheme} from '../../reducers/theme.js';
import {persistTheme} from '../../lib/themes/themePersistance.js';
import rainbowIcon from './tw-accent-rainbow.svg';
import styles from './settings-menu.css';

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

const ColorIcon = ({id, color}) => (icons[id] ? (
    <img
        className={styles.accentIconOuter}
        src={icons[id]}
        draggable={false}
        alt=""
    />
) : (
    <span
        className={styles.accentIconOuter}
        style={{
            backgroundColor: id === ACCENT_CUSTOM ? color : ACCENT_MAP[id].guiColors['looks-secondary'],
            backgroundImage: id === ACCENT_CUSTOM ? 'none' : ACCENT_MAP[id].guiColors['menu-bar-background-image']
        }}
    />
));
ColorIcon.propTypes = {id: PropTypes.string, color: PropTypes.string};

class AccentThemeMenu extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, ['handleOpenCustomColor', 'handleCloseCustomColor', 'handleApplyCustomColor', 'handleReset']);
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
                <SubmenuItem
                    isRtl={isRtl}
                    open={isOpen}
                    onOpen={onOpenMenu}
                    onClose={onCloseMenu}
                    icon={<ColorIcon
                        id={theme.accent}
                        color={theme.customAccent}
                    />}
                    label={<FormattedMessage
                        defaultMessage="Accent"
                        description="Label for menu to choose accent color (eg. TurboWarp's red, Scratch's purple)"
                        id="tw.menuBar.accent"
                    />}
                >
                    {Object.keys(options).map(id => (
                        <MenuItem
                            key={id}
                            selected={theme.accent === id}
                            // eslint-disable-next-line react/jsx-no-bind
                            onClick={() => onChangeTheme(theme.set('accent', id))}
                        >
                            <ColorIcon id={id} />
                            <FormattedMessage {...options[id]} />
                        </MenuItem>
                    ))}
                    <MenuItem
                        selected={theme.accent === ACCENT_CUSTOM}
                        onClick={this.handleOpenCustomColor}
                    >
                        <ColorIcon
                            id={ACCENT_CUSTOM}
                            color={theme.customAccent}
                        />
                        <FormattedMessage {...customColorMessages.custom} />
                    </MenuItem>
                </SubmenuItem>
                {this.state.customDialogOpen && <CustomColorDialog
                    open
                    color={theme.customAccent}
                    isCustomActive={theme.accent === ACCENT_CUSTOM}
                    onApply={this.handleApplyCustomColor}
                    onReset={this.handleReset}
                    onRequestClose={this.handleCloseCustomColor}
                />}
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
    onOpenMenu: () => dispatch(openAccentMenu()),
    onCloseMenu: () => dispatch(closeAccentMenu())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(AccentThemeMenu);
