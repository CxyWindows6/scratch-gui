import React from 'react';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import bindAll from 'lodash.bindall';
import {applyGuiColors} from '../lib/themes/guiHelpers';
import {BLOCKS_CUSTOM, Theme} from '../lib/themes';
import {detectTheme, onSystemPreferenceChange} from '../lib/themes/themePersistance';
import {setTheme} from '../reducers/theme';

const TWThemeManagerHOC = function (WrappedComponent) {
    class TWThemeManagerComponent extends React.Component {
        constructor (props) {
            super(props);
            bindAll(this, [
                'handleSystemThemeChange'
            ]);
            // Startup synchronization, not a user action: the accent here is whatever
            // is in the store, which on a fresh profile is the out-of-the-box default.
            // Passing userInitiated would let that default masquerade as a choice and
            // drag the Surge brand palette to red. See applyGuiColors().
            applyGuiColors(props.reduxTheme, {userInitiated: false});
        }
        componentDidMount () {
            this.removeListeners = onSystemPreferenceChange(this.handleSystemThemeChange);
            // Fired by the mdui bridge when the light/dark mode or palette changed.
            // That is a re-derivation of an existing choice, not a new one.
            this.handleSurgeThemeChanged = () => {
                applyGuiColors(this.props.reduxTheme, {userInitiated: false});
            };
            window.addEventListener('surge-theme-changed', this.handleSurgeThemeChanged);
        }
        componentDidUpdate (prevProps) {
            if (prevProps.reduxTheme !== this.props.reduxTheme) {
                // The only path that represents a deliberate choice: the theme in the
                // store changed, which happens when a menu dispatches setTheme.
                applyGuiColors(this.props.reduxTheme, {userInitiated: true});
            }
        }
        componentWillUnmount () {
            this.removeListeners();
            if (this.handleSurgeThemeChanged) {
                window.removeEventListener('surge-theme-changed', this.handleSurgeThemeChanged);
            }
        }
        // Surge Editor (mdui): the GUI theme layer was retired — mdui follows
        // the system preference on its own. Re-run applyGuiColors here so the
        // legacy --ui-* variables track the mdui light/dark mode, and only
        // update the scratch theme when the contrast preference changed.
        handleSystemThemeChange () {
            // A system light/dark switch. It is not an accent selection, so the
            // palette must not be re-derived from it.
            applyGuiColors(this.props.reduxTheme, {userInitiated: false});
            let newTheme = detectTheme();
            if (this.props.reduxTheme.blocks === BLOCKS_CUSTOM) {
                newTheme = newTheme.set('blocks', BLOCKS_CUSTOM);
            }
            this.props.onChangeTheme(newTheme);
        }
        render () {
            const {
                /* eslint-disable no-unused-vars */
                reduxTheme,
                onChangeTheme,
                /* eslint-enable no-unused-vars */
                ...props
            } = this.props;
            return (
                <WrappedComponent
                    {...props}
                />
            );
        }
    }

    TWThemeManagerComponent.propTypes = {
        reduxTheme: PropTypes.instanceOf(Theme),
        onChangeTheme: PropTypes.func
    };

    const mapStateToProps = (state, ownProps) => ({
        // Allow embed page to override theme
        reduxTheme: ownProps.theme || state.scratchGui.theme.theme
    });

    const mapDispatchToProps = dispatch => ({
        onChangeTheme: theme => dispatch(setTheme(theme))
    });

    return connect(
        mapStateToProps,
        mapDispatchToProps
    )(TWThemeManagerComponent);
};

export default TWThemeManagerHOC;
