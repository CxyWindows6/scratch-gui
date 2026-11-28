import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, injectIntl, intlShape, FormattedMessage} from 'react-intl';

import {MduiDialog, MduiButton, MduiIconButton} from '../../lib/mdui';

import styles from './modal.css';

const messages = defineMessages({
    back: {
        defaultMessage: 'Back',
        description: 'Accessible name of the back button in a full screen modal',
        id: 'gui.modal.back'
    },
    close: {
        defaultMessage: 'Close',
        description: 'Close button in modal',
        id: 'gui.modal.close'
    }
});

/*
    MD3 dialog shell.
    -----------------
    One <mdui-dialog> per modal, with a fixed anatomy (see modal.css for the full
    contract):

        <mdui-dialog>                      container: surface-container-high,
                                          28dp corner, elevation level3, scrim
          <img slot="icon">                optional icon above the headline
          <div slot="headline" .headline>  headline-small row:
              [help]  [title]  [actions]       leading / title / trailing
          {children}                       body - body-medium
          <MduiButton slot="action">       action bar (right-aligned, text/tonal)

    A modal therefore supplies only its title (contentLabel), its body children
    and, if it has actions, buttons carrying slot="action". No modal positions
    itself: mdui owns the host (fixed/inset:0/flex centring) and ::part(panel).

    Closing
    -------
    Everything that closes the dialog (ESC, overlay click, the trailing close
    button, the fullscreen back button) goes through beginClose() -> open=false
    so mdui plays its close animation and emits 'closed', which is the single
    place onRequestClose is called from.
*/

const ModalComponent = props => {
    // Set as soon as the mdui dialog starts closing (ESC key, overlay click,
    // back button). While it is true, the `open` prop below stays false so
    // that the wrapper's componentDidUpdate property sync cannot force the
    // dialog back open in the middle of its close animation when an unrelated
    // Redux update re-renders this component. The ref resets naturally when
    // the modal is unmounted and later recreated.
    // Start closed so mdui performs its entrance animation once the dialog
    // is mounted and then opened via state (rather than mounting already-open,
    // which mdui treats as a first render with a zero-duration animation).
    const [open, setOpen] = React.useState(false);
    const closingRef = React.useRef(false);

    React.useEffect(() => {
        const raf = requestAnimationFrame(() => setOpen(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    // Once closing starts, keep `open` from being forced back open by an
    // unrelated re-render, and let mdui play the close animation. `onClosed`
    // (fired after the animation) is what finally notifies the caller.
    const beginClose = React.useCallback(() => {
        if (closingRef.current) return;
        closingRef.current = true;
        setOpen(false);
    }, []);

    const hasHeadline = Boolean(props.contentLabel);
    const hasIcon = Boolean(props.headerImage);
    const headlineClassName = classNames(
        styles.headline,
        {
            // MD3 centred the headline when the dialog carries an icon above it.
            [styles.headlineWithIcon]: hasIcon
        },
        props.headerClassName
    );

    return (
        <MduiDialog
            dir={props.isRtl ? 'rtl' : 'ltr'}
            open={open}
            fullscreen={props.fullScreen}
            /* Only string labels can become an attribute; node labels are the
               caller's responsibility (they must provide their own label). */
            aria-label={
                typeof props.contentLabel === 'string' ?
                    props.contentLabel :
                    null
            }
            closeOnEsc
            closeOnOverlayClick
            onClose={beginClose}
            onClosed={props.onRequestClose}
            className={classNames(styles.modalContent, props.className, {
                [styles.fullScreen]: props.fullScreen
            })}
        >
            {props.headerImage ? (
                <img
                    slot="icon"
                    className={styles.headerImage}
                    src={props.headerImage}
                    alt=""
                    draggable={false}
                />
            ) : null}
            {hasHeadline ? (
                <div
                    slot="headline"
                    className={headlineClassName}
                >
                    {/* MD3 full-screen dialog: the dismiss affordance is a
                        leading icon button, not a trailing one. */}
                    {props.fullScreen ? (
                        <MduiIconButton
                            icon="arrow_back"
                            className={styles.headlineLeading}
                            aria-label={props.intl.formatMessage(messages.back)}
                            onClick={beginClose}
                        />
                    ) : null}
                    <span className={styles.headlineText}>
                        {props.contentLabel}
                    </span>
                    <div className={styles.headlineActions}>
                        {props.onHelp ? (
                            <MduiButton
                                variant="text"
                                icon="help"
                                onClick={props.onHelp}
                            >
                                <FormattedMessage
                                    defaultMessage="Help"
                                    description="Help button in modal"
                                    id="gui.modal.help"
                                />
                            </MduiButton>
                        ) : null}
                        {props.fullScreen ? null : (
                            <MduiIconButton
                                icon="close"
                                aria-label={props.intl.formatMessage(messages.close)}
                                onClick={beginClose}
                            />
                        )}
                    </div>
                </div>
            ) : null}
            {props.children}
        </MduiDialog>
    );
};

ModalComponent.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    contentLabel: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.object
    ]).isRequired,
    fullScreen: PropTypes.bool,
    headerClassName: PropTypes.string,
    headerImage: PropTypes.string,
    intl: intlShape.isRequired,
    isRtl: PropTypes.bool,
    onHelp: PropTypes.func,
    onRequestClose: PropTypes.func
};

export default injectIntl(ModalComponent);
