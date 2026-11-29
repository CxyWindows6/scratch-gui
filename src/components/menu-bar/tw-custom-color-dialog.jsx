import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import bindAll from 'lodash.bindall';

import Button from '../button/button.jsx';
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

// A native dialog preserves the independent custom accent setting without a UI library.
class CustomColorDialog extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleApply',
            'handleBackdropClick',
            'handleCancel',
            'handleHexChange',
            'handlePickerChange',
            'handleReset'
        ]);
        const initial = props.color || FALLBACK_COLOR;
        this.state = {
            color: toPickerValue(initial),
            hexInput: toPickerValue(initial),
            invalid: false
        };
    }
    componentDidMount () {
        if (this.dialog && this.props.open) this.dialog.showModal();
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
        this.props.onApply(toPickerValue(this.state.hexInput || this.state.color));
    }
    handleReset () {
        this.props.onReset();
    }
    handleBackdropClick (event) {
        if (event.target !== event.currentTarget) return;
        const {left, right, top, bottom} = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
            this.handleCancel();
        }
    }
    handleCancel () {
        this.props.onRequestClose();
    }
    render () {
        const {intl, isCustomActive} = this.props;
        const {color, hexInput, invalid} = this.state;
        return (
            <dialog
                // eslint-disable-next-line react/jsx-no-bind
                ref={element => {
                    this.dialog = element;
                }}
                dir={intl.locale.indexOf('ar') === 0 || intl.locale.indexOf('he') === 0 ? 'rtl' : 'ltr'}
                aria-labelledby="custom-color-title"
                onCancel={this.handleCancel}
                onClick={this.handleBackdropClick}
                onClose={this.handleCancel}
                className={styles.dialog}
            >
                <div
                    id="custom-color-title"
                    className={styles.headline}
                >
                    <FormattedMessage {...messages.headline} />
                </div>
                <div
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
                    <label className={styles.hexField}>
                        <FormattedMessage {...messages.hexLabel} />
                        <input
                            type="text"
                            placeholder={intl.formatMessage(messages.hexPlaceholder)}
                            value={hexInput}
                            aria-invalid={invalid}
                            {...(invalid ? {'aria-describedby': 'custom-color-error'} : {})}
                            onChange={this.handleHexChange}
                        />
                    </label>
                    {invalid && <div
                        id="custom-color-error"
                        role="alert"
                    >
                        <FormattedMessage {...messages.invalidColor} />
                    </div>}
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
                <Button
                    disabled={!isCustomActive}
                    onClick={this.handleReset}
                >
                    <FormattedMessage {...messages.reset} />
                </Button>
                <Button
                    onClick={this.handleCancel}
                >
                    <FormattedMessage {...messages.cancel} />
                </Button>
                <Button
                    disabled={invalid}
                    onClick={this.handleApply}
                >
                    <FormattedMessage {...messages.apply} />
                </Button>
            </dialog>
        );
    }
}

CustomColorDialog.propTypes = {
    intl: intlShape.isRequired,
    color: PropTypes.string,
    isCustomActive: PropTypes.bool,
    onApply: PropTypes.func.isRequired,
    onReset: PropTypes.func.isRequired,
    onRequestClose: PropTypes.func.isRequired,
    open: PropTypes.bool
};

export default injectIntl(CustomColorDialog);
