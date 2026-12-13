import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';

import Box from '../box/box.jsx';
import Modal from '../../containers/modal.jsx';

import styles from './confirm-modal.css';

const messages = defineMessages({
    confirm: {
        defaultMessage: 'OK',
        description: 'Button in a confirmation dialog to proceed',
        id: 'gui.confirmModal.ok'
    },
    cancel: {
        defaultMessage: 'Cancel',
        description: 'Button in a confirmation dialog to abort',
        id: 'gui.confirmModal.cancel'
    },
    delete: {
        defaultMessage: 'Delete',
        description: 'Button in a confirmation dialog that deletes something',
        id: 'gui.confirmModal.delete'
    },
    titleConfirm: {
        defaultMessage: 'Confirm',
        description: 'Default heading of a confirmation dialog',
        id: 'gui.confirmModal.titleConfirm'
    },
    titlePrompt: {
        defaultMessage: 'Prompt',
        description: 'Default heading of a text prompt dialog',
        id: 'gui.confirmModal.titlePrompt'
    }
});

/**
 * In-editor confirmation / text-input dialog built on the shared Modal base.
 * Adapted from the DOM-building logic in src/addons/modal.js: native OK/Cancel
 * buttons, Enter confirms, Esc cancels, clicking the overlay cancels.
 *
 * Props:
 *   title          - heading shown in the modal header (also the aria label)
 *   message        - body text; may be a string or a React node
 *   children       - alternative body content (preferred for rich content)
 *   confirmLabel   - label for the confirm button (React node or string)
 *   cancelLabel    - label for the cancel button (React node or string)
 *   danger         - destructive action: button order stays Cancel-then-Confirm,
 *                    initial focus lands on Cancel, and Enter does not confirm
 *   showInput      - render a text input (prompt mode)
 *   defaultValue   - initial input value (prompt mode)
 *   inputType      - input type attribute (prompt mode, default "text")
 *   onConfirm      - called with the input value in prompt mode, else no args
 *   onCancel       - called when the user cancels (Esc, overlay click, button)
 */
class ConfirmModal extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleCancel',
            'handleConfirm',
            'handleInputChange',
            'handleKeyDown'
        ]);
        this.state = {
            value: props.defaultValue || ''
        };
        this.cancelButtonRef = React.createRef();
        this.confirmButtonRef = React.createRef();
        this.inputRef = React.createRef();
    }
    componentDidMount () {
        // react-modal captures focus when the modal opens; re-aim it at the
        // safe default: the input in prompt mode, Cancel for destructive
        // confirms, otherwise the confirm button.
        if (this.props.showInput && this.inputRef.current) {
            this.inputRef.current.focus();
            this.inputRef.current.select();
        } else if (this.props.danger && this.cancelButtonRef.current) {
            this.cancelButtonRef.current.focus();
        } else if (this.confirmButtonRef.current) {
            this.confirmButtonRef.current.focus();
        }
    }
    handleCancel () {
        this.props.onCancel();
    }
    handleConfirm () {
        if (this.props.showInput) {
            this.props.onConfirm(this.state.value);
        } else {
            this.props.onConfirm();
        }
    }
    handleInputChange (e) {
        this.setState({value: e.target.value});
    }
    handleKeyDown (e) {
        if (e.key === 'Enter') {
            // Danger confirms must never be triggered by a stray Enter.
            if (this.props.danger) return;
            this.handleConfirm();
        }
    }
    render () {
        const {
            cancelLabel,
            children,
            confirmLabel,
            danger,
            defaultValue, // eslint-disable-line no-unused-vars
            inputType,
            message,
            onCancel, // eslint-disable-line no-unused-vars
            onConfirm, // eslint-disable-line no-unused-vars
            showInput,
            title: titleProp
        } = this.props;
        const title = titleProp || (showInput ?
            this.props.intl.formatMessage(messages.titlePrompt) :
            this.props.intl.formatMessage(messages.titleConfirm));
        return (
            <Modal
                className={styles.modalContent}
                contentLabel={title}
                id="confirmModal"
                onRequestClose={this.handleCancel}
                shouldCloseOnEsc
                shouldCloseOnOverlayClick
            >
                <Box
                    className={styles.body}
                    onKeyDown={this.handleKeyDown}
                >
                    {children || (
                        <div className={styles.message}>
                            {message}
                        </div>
                    )}
                    {showInput && (
                        <input
                            autoFocus
                            className={styles.input}
                            aria-label={typeof message === 'string' ? message : null}
                            onChange={this.handleInputChange}
                            ref={this.inputRef}
                            type={inputType || 'text'}
                            value={this.state.value}
                        />
                    )}
                    <Box className={styles.buttonRow}>
                        <button
                            className={styles.cancelButton}
                            onClick={this.handleCancel}
                            ref={this.cancelButtonRef}
                            type="button"
                        >
                            {cancelLabel || <FormattedMessage {...messages.cancel} />}
                        </button>
                        <button
                            className={danger ? styles.dangerButton : styles.okButton}
                            onClick={this.handleConfirm}
                            ref={this.confirmButtonRef}
                            type="button"
                        >
                            {confirmLabel || (
                                danger ?
                                    <FormattedMessage {...messages.delete} /> :
                                    <FormattedMessage {...messages.confirm} />
                            )}
                        </button>
                    </Box>
                </Box>
            </Modal>
        );
    }
}

ConfirmModal.propTypes = {
    intl: intlShape,
    cancelLabel: PropTypes.node,
    children: PropTypes.node,
    confirmLabel: PropTypes.node,
    danger: PropTypes.bool,
    defaultValue: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.number
    ]),
    inputType: PropTypes.string,
    message: PropTypes.node,
    onCancel: PropTypes.func.isRequired,
    onConfirm: PropTypes.func.isRequired,
    showInput: PropTypes.bool,
    title: PropTypes.string
};

export default injectIntl(ConfirmModal);
