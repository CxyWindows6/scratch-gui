import React from 'react';
import ReactDOM from 'react-dom';
import {Provider} from 'react-redux';
import ConnectedIntlProvider from './connected-intl-provider.jsx';
import ConfirmModal from '../components/confirm-modal/confirm-modal.jsx';
import {showDynamicMessage} from '../reducers/alerts';

/**
 * Imperative in-editor confirm / prompt built on ConfirmModal.
 * Logic adapted from the DOM-building confirm/prompt in src/addons/modal.js:
 * OK/Cancel native buttons, Enter confirms, Esc cancels, overlay click cancels.
 *
 * Calls queue one at a time so a second request cannot clobber the first.
 * If the Redux store is unavailable (very early startup), falls back to the
 * native dialog so the caller still gets a definitive answer.
 */

let dialogQueue = Promise.resolve();

const getStore = () => {
    if (typeof window === 'object') return window.ReduxStore;
    return null;
};

const renderDialog = options => new Promise(resolve => {
    const {
        cancelLabel,
        confirmLabel,
        danger,
        defaultValue,
        inputType,
        message,
        showInput,
        title
    } = options;

    const container = document.createElement('div');
    const host = document.querySelector('[data-right-workspace-host]') || document.body;
    host.appendChild(container);
    let settled = false;

    const settle = result => {
        if (settled) return;
        settled = true;
        ReactDOM.unmountComponentAtNode(container);
        container.remove();
        resolve(result);
    };

    const store = getStore();
    if (!store) {
        // No in-editor UI mounted yet; native dialog is the only option.
        if (showInput) {
            settle(window.prompt( // eslint-disable-line no-alert
                message,
                defaultValue === null || typeof defaultValue === 'undefined' ? '' : defaultValue
            ));
        } else {
            settle(window.confirm(message)); // eslint-disable-line no-alert
        }
        return;
    }

    ReactDOM.render(
        <Provider store={store}>
            <ConnectedIntlProvider>
                <ConfirmModal
                    cancelLabel={cancelLabel}
                    confirmLabel={confirmLabel}
                    danger={danger}
                    defaultValue={defaultValue}
                    inputType={inputType}
                    message={message}
                    // eslint-disable-next-line react/jsx-no-bind
                    onCancel={() => settle(showInput ? null : false)}
                    // eslint-disable-next-line react/jsx-no-bind
                    onConfirm={value => settle(showInput ? value : true)}
                    showInput={showInput}
                    title={title}
                />
            </ConnectedIntlProvider>
        </Provider>,
        container
    );
});

const enqueue = options => {
    const result = dialogQueue.then(() => renderDialog(options));
    // Keep the chain alive whatever this dialog resolves to.
    dialogQueue = result.then(() => {}, () => {});
    return result;
};

/**
 * @param {object} options - dialog options object
 * @param {string} [options.title] - modal heading; defaults to "Confirm"
 * @param {string} options.message - body text (already localized by the caller)
 * @param {boolean} [options.danger] - destructive action styling/focus behaviour
 * @param {*} [options.confirmLabel] - confirm button label node
 * @param {*} [options.cancelLabel] - cancel button label node
 * @returns {Promise<boolean>} true when the user confirms
 */
const confirm = options => enqueue(Object.assign({}, options, {showInput: false}));

/**
 * @param {object} options - prompt options object
 * @param {string} [options.title] - modal heading; defaults to "Prompt"
 * @param {string} options.message - prompt text (already localized by the caller)
 * @param {string|number} [options.defaultValue] - initial input value
 * @param {string} [options.inputType] - input type attribute
 * @param {*} [options.confirmLabel] - confirm button label node
 * @param {*} [options.cancelLabel] - cancel button label node
 * @returns {Promise<string|null>} the entered text, or null when cancelled
 */
const promptInput = options => enqueue(Object.assign({}, options, {showInput: true}));

/**
 * Turn an unknown thrown value into a short, single-line, user-safe string:
 * never the raw Error/stack, at most 200 characters.
 *
 * @param {*} error - thrown value (usually an Error)
 * @param {string} fallback - text used when the error has no readable message
 * @returns {string} cleaned message
 */
const sanitizeErrorMessage = (error, fallback) => {
    const raw = error && error.message ? String(error.message) : '';
    const cleaned = raw.replace(/\s+/g, ' ').trim();
    if (!cleaned) return fallback;
    return cleaned.length > 200 ? `${cleaned.slice(0, 197)}…` : cleaned;
};

/**
 * Dispatch a dynamic toast through the alerts system using the global store.
 * No-ops (with a console warning) when the store is not mounted yet, which
 * can only happen during very early startup.
 *
 * @param {string} message - plain message text to display
 */
const showMessage = message => {
    const store = getStore();
    if (!store || !message) {
        if (message) {
            // eslint-disable-next-line no-console
            console.warn(message);
        }
        return;
    }
    showDynamicMessage(store.dispatch, message);
};

export {
    confirm,
    promptInput,
    sanitizeErrorMessage,
    showMessage
};
