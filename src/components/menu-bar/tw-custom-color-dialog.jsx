import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import bindAll from 'lodash.bindall';

import {MduiButton, MduiDialog, MduiTextField} from '../../lib/mdui';
import {
    clearSurgeCustomColor,
    getCustomSeedColor,
    getSurgePalette,
    setSurgeCustomColor
} from '../../lib/mdui-theme';
import styles from './tw-custom-color-dialog.css';

const messages = defineMessages({
    headline: {
        defaultMessage: 'Custom colour',
        description: 'Title of the dialog where the user picks their own theme colour',
        id: 'tw.customColor.headline'
    },
    description: {
        defaultMessage: 'Pick any colour. The whole interface is re-themed from it.',
        description: 'One-line explanation under the custom colour dialog title',
        id: 'tw.customColor.description'
    },
    pickerLabel: {
        defaultMessage: 'Colour',
        description: 'Label for the native colour picker input',
        id: 'tw.customColor.pickerLabel'
    },
    hexLabel: {
        defaultMessage: 'Hex value',
        description: 'Label for the text field where a hex colour can be typed',
        id: 'tw.customColor.hexLabel'
    },
    hexPlaceholder: {
        defaultMessage: '#ff6b35',
        description: 'Placeholder showing the expected hex colour format',
        id: 'tw.customColor.hexPlaceholder'
    },
    invalidColor: {
        defaultMessage: 'Enter a colour like #ff6b35.',
        description: 'Validation error shown when the typed colour is not a valid hex value',
        id: 'tw.customColor.invalid'
    },
    apply: {
        defaultMessage: 'Apply',
        description: 'Button that applies the chosen custom colour',
        id: 'tw.customColor.apply'
    },
    cancel: {
        defaultMessage: 'Cancel',
        description: 'Button that closes the custom colour dialog without applying',
        id: 'tw.customColor.cancel'
    },
    reset: {
        defaultMessage: 'Reset to default',
        description: 'Button that removes the custom colour and restores the default theme',
        id: 'tw.customColor.reset'
    },
    preview: {
        defaultMessage: 'Preview',
        description: 'Label for the live preview swatch of the custom colour',
        id: 'tw.customColor.preview'
    }
});

// The seed the picker opens on when the user has never chosen a colour: the brand
// seed, so the dialog starts from something recognisable rather than mid-grey.
const FALLBACK_COLOR = '#ff6b35';

const isValidHex = value => /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value || '').trim());

// <input type="color"> only accepts the 6-digit #rrggbb form.
const toPickerValue = value => {
    const raw = String(value || '')
        .trim()
        .replace(/^#/, '');
    if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) return FALLBACK_COLOR;
    const full = raw.length === 3 ?
        raw.split('')
            .map(char => char + char)
            .join('') :
        raw;
    return `#${full.toLowerCase()}`;
};

/**
 * The custom theme colour picker.
 *
 * Design note: the colour control is a NATIVE <input type="color">. mdui ships no
 * colour picker, and Material Design 3 does not specify one, so there is no
 * in-house component to follow. The native control brings its own eyedropper,
 * gamut surface and hex entry, and behaves consistently across platforms. A
 * hand-drawn HSV panel would have to re-implement keyboard accessibility, contrast
 * feedback and gamut clamping to match it. If an MD3-styled panel is wanted later
 * it can be built from mdui-slider without disturbing this component's contract.
 *
 * The dialog renders its own <mdui-dialog> rather than reusing components/modal,
 * because that component owns project-level modal chrome (header image, help
 * button, fullscreen handling) that a colour picker has no use for; it does reuse
 * the same MD3 metrics (extra-large corner, level-3 elevation, scrim overlay).
 */
class CustomColorDialog extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleApply',
            'handleCancel',
            'handleHexChange',
            'handleOpen',
            'handlePickerChange',
            'handleReset'
        ]);
        const initial = getCustomSeedColor() || FALLBACK_COLOR;
        this.state = {
            color: toPickerValue(initial),
            hexInput: toPickerValue(initial),
            invalid: false
        };
    }
    /**
     * Reset the controls each time the dialog opens.
     *
     * Driven by mdui-dialog's own `open` event rather than by componentDidUpdate:
     * the event marks the exact moment the user is about to see the controls, and
     * writing state there is an ordinary event handler rather than a derived-state
     * write during an update. Reopening must show the colour currently in effect,
     * not whatever was typed and then cancelled last time.
     */
    handleOpen () {
        const current = toPickerValue(getCustomSeedColor() || FALLBACK_COLOR);
        this.setState({color: current, hexInput: current, invalid: false});
    }
    handlePickerChange (event) {
        const value = event.target.value;
        this.setState({color: value, hexInput: value, invalid: false});
    }
    handleHexChange (event) {
        const value = event.target.value;
        this.setState({
            hexInput: value,
            invalid: value.length > 0 && !isValidHex(value),
            color: isValidHex(value) ? toPickerValue(value) : this.state.color
        });
    }
    handleApply () {
        if (this.state.invalid) return;
        setSurgeCustomColor(this.state.hexInput || this.state.color);
        this.props.onRequestClose();
    }
    handleReset () {
        clearSurgeCustomColor();
        this.props.onRequestClose();
    }
    handleCancel () {
        this.props.onRequestClose();
    }
    render () {
        const {intl, open} = this.props;
        const {color, hexInput, invalid} = this.state;
        const isCustomActive = getSurgePalette() === 'custom';
        return (
            <MduiDialog
                dir={intl.locale.indexOf('ar') === 0 || intl.locale.indexOf('he') === 0 ? 'rtl' : 'ltr'}
                open={open}
                closeOnEsc
                closeOnOverlayClick
                onOpen={this.handleOpen}
                onClosed={this.handleCancel}
                className={styles.dialog}
            >
                <div
                    slot="headline"
                    className={styles.headline}
                >
                    <FormattedMessage {...messages.headline} />
                </div>
                <div
                    slot="description"
                    className={styles.description}
                >
                    <FormattedMessage {...messages.description} />
                </div>
                <div className={styles.body}>
                    <div className={styles.row}>
                        <label
                            className={styles.pickerLabel}
                            htmlFor="surge-custom-color-input"
                        >
                            <FormattedMessage {...messages.pickerLabel} />
                        </label>
                        <input
                            id="surge-custom-color-input"
                            className={styles.picker}
                            type="color"
                            value={color}
                            onChange={this.handlePickerChange}
                        />
                    </div>
                    <MduiTextField
                        className={styles.hexField}
                        label={intl.formatMessage(messages.hexLabel)}
                        placeholder={intl.formatMessage(messages.hexPlaceholder)}
                        value={hexInput}
                        error={invalid}
                        helper={invalid ? intl.formatMessage(messages.invalidColor) : ''}
                        onInput={this.handleHexChange}
                    />
                    <div className={styles.previewRow}>
                        <span className={styles.previewLabel}>
                            <FormattedMessage {...messages.preview} />
                        </span>
                        <span
                            className={styles.previewSwatch}
                            style={{backgroundColor: color}}
                        />
                    </div>
                </div>
                <MduiButton
                    slot="action"
                    variant="text"
                    disabled={!isCustomActive}
                    onClick={this.handleReset}
                >
                    <FormattedMessage {...messages.reset} />
                </MduiButton>
                <MduiButton
                    slot="action"
                    variant="text"
                    onClick={this.handleCancel}
                >
                    <FormattedMessage {...messages.cancel} />
                </MduiButton>
                <MduiButton
                    slot="action"
                    variant="filled"
                    disabled={invalid}
                    onClick={this.handleApply}
                >
                    <FormattedMessage {...messages.apply} />
                </MduiButton>
            </MduiDialog>
        );
    }
}

CustomColorDialog.propTypes = {
    intl: intlShape.isRequired,
    onRequestClose: PropTypes.func.isRequired,
    open: PropTypes.bool
};

export default injectIntl(CustomColorDialog);
