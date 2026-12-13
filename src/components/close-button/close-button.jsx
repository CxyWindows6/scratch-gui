import PropTypes from 'prop-types';
import React from 'react';
import classNames from 'classnames';

import styles from './close-button.css';
import closeIcon from './icon--close.svg';
import closeIconOrange from './icon--close-orange.svg';
import backIcon from '../../lib/assets/icon--back.svg';

let closeIcons = {};

const CloseButton = props => {
    // Native-button keyboard semantics (Enter on keydown, Space on keyup).
    const handleKeyDown = event => {
        if (event.repeat) return;
        if (event.key === ' ') {
            event.preventDefault();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            props.onClick(event);
        }
    };
    const handleKeyUp = event => {
        if (event.key === ' ') {
            event.preventDefault();
            props.onClick(event);
        }
    };
    return (
        <div
            aria-label={props.ariaLabel || 'Close'}
            className={classNames(
                styles.closeButton,
                props.className,
                {
                    [styles.small]: props.size === CloseButton.SIZE_SMALL,
                    [styles.large]: props.size === CloseButton.SIZE_LARGE,
                    [styles.orange]: props.color === CloseButton.COLOR_ORANGE
                }
            )}
            role="button"
            tabIndex="0"
            onClick={props.onClick}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyDown={handleKeyDown}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyUp={handleKeyUp}
        >
            {props.buttonType === 'back' ?
                <img
                    className={styles.backIcon}
                    src={backIcon}
                    alt=""
                    draggable={false}
                /> :
                <img
                    className={classNames(
                        styles.closeIcon,
                        {
                            [styles[props.color]]: (props.color !== CloseButton.COLOR_NEUTRAL)
                        }
                    )}
                    src={(props.color && closeIcons[props.color]) ?
                        closeIcons[props.color] :
                        closeIcon
                    }
                    alt=""
                    draggable={false}
                />
            }
        </div>
    );
};

CloseButton.SIZE_SMALL = 'small';
CloseButton.SIZE_LARGE = 'large';

CloseButton.COLOR_NEUTRAL = 'neutral';
CloseButton.COLOR_GREEN = 'green';
CloseButton.COLOR_ORANGE = 'orange';
closeIcons = {
    [CloseButton.COLOR_NEUTRAL]: closeIcon,
    [CloseButton.COLOR_GREEN]: closeIcon, // TODO: temporary, need green icon
    [CloseButton.COLOR_ORANGE]: closeIconOrange
};


CloseButton.propTypes = {
    ariaLabel: PropTypes.string,
    buttonType: PropTypes.oneOf(['back', 'close']),
    className: PropTypes.string,
    color: PropTypes.string,
    onClick: PropTypes.func.isRequired,
    size: PropTypes.oneOf([CloseButton.SIZE_SMALL, CloseButton.SIZE_LARGE])
};

CloseButton.defaultProps = {
    color: CloseButton.COLOR_NEUTRAL,
    size: CloseButton.SIZE_LARGE,
    buttonType: 'close'
};

export default CloseButton;
