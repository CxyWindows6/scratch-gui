import PropTypes from 'prop-types';
import React from 'react';
import classNames from 'classnames';

import {defineMessages, injectIntl, intlShape} from 'react-intl';

import styles from './play-button.css';

import playIcon from './icon--play.svg';
import stopIcon from './icon--stop.svg';

const messages = defineMessages({
    play: {
        id: 'gui.playButton.play',
        description: 'Title of the button to start playing the sound',
        defaultMessage: 'Play'
    },
    stop: {
        id: 'gui.playButton.stop',
        description: 'Title of the button to stop the sound',
        defaultMessage: 'Stop'
    }
});

const noop = () => {};

const PlayButtonComponent = ({
    className,
    disabled,
    intl,
    isPlaying,
    onClick,
    onMouseDown,
    onMouseEnter,
    onMouseLeave,
    onToggle,
    setButtonRef,
    ...props
}) => {
    const label = isPlaying ?
        intl.formatMessage(messages.stop) :
        intl.formatMessage(messages.play);

    // Keyboard channel only: mouse preview stays on mousedown/hover/touch.
    // Enter activates on keydown, Space arms on keydown and toggles on keyup,
    // mirroring button.jsx; repeat events are ignored.
    const handleKeyDown = event => {
        if (event.repeat || disabled) return;
        if (event.key === ' ') {
            event.preventDefault();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (onToggle) onToggle(event);
        }
    };
    const handleKeyUp = event => {
        if (disabled) return;
        if (event.key === ' ') {
            event.preventDefault();
            if (onToggle) onToggle(event);
        }
    };

    return (
        <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label={label}
            aria-disabled={disabled || null}
            className={classNames(styles.playButton, className, {
                [styles.playing]: isPlaying
            })}
            onClick={disabled ? noop : onClick}
            onMouseDown={onMouseDown}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyDown={handleKeyDown}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyUp={handleKeyUp}
            ref={setButtonRef}
            {...props}
        >
            <img
                className={styles.playIcon}
                draggable={false}
                alt=""
                src={isPlaying ? stopIcon : playIcon}
            />
        </div>
    );
};

PlayButtonComponent.propTypes = {
    className: PropTypes.string,
    disabled: PropTypes.bool,
    intl: intlShape,
    isPlaying: PropTypes.bool.isRequired,
    onClick: PropTypes.func.isRequired,
    onMouseDown: PropTypes.func.isRequired,
    onMouseEnter: PropTypes.func.isRequired,
    onMouseLeave: PropTypes.func.isRequired,
    onToggle: PropTypes.func,
    setButtonRef: PropTypes.func.isRequired
};

export default injectIntl(PlayButtonComponent);
