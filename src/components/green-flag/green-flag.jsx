import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';

import greenFlagIcon from './icon--green-flag.svg';
import styles from './green-flag.css';

const GreenFlagComponent = function (props) {
    const {
        active,
        className,
        onClick,
        title,
        ...componentProps
    } = props;
    return (
        <button
            type="button"
            className={classNames(
                className,
                styles.greenFlag,
                {
                    [styles.isActive]: active
                }
            )}
            title={title}
            aria-label={title}
            aria-pressed={active}
            onClick={onClick}
            // tw: also fire click when opening context menu
            // (right click everywhere, alt+click on Chromebooks)
            onContextMenu={onClick}
            {...componentProps}
        >
            <img
                className={styles.greenFlagIcon}
                draggable={false}
                src={greenFlagIcon}
                alt=""
            />
        </button>
    );
};
GreenFlagComponent.propTypes = {
    active: PropTypes.bool,
    className: PropTypes.string,
    onClick: PropTypes.func.isRequired,
    title: PropTypes.string
};
GreenFlagComponent.defaultProps = {
    active: false,
    title: 'Go'
};
export default GreenFlagComponent;
