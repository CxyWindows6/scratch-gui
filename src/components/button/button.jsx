import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';

import styles from './button.css';

const ButtonComponent = ({
    className,
    disabled,
    iconClassName,
    iconSrc,
    iconWidth,
    iconHeight,
    onClick,
    children,
    ...props
}) => {

    if (disabled) {
        onClick = function () {};
    }

    // Native-button keyboard semantics for this span-based button:
    // Enter activates on keydown, Space arms on keydown and activates on keyup.
    const handleKeyDown = event => {
        if (event.repeat || disabled) return;
        if (event.key === ' ') {
            event.preventDefault();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            onClick(event);
        }
    };
    const handleKeyUp = event => {
        if (disabled) return;
        if (event.key === ' ') {
            event.preventDefault();
            onClick(event);
        }
    };

    const icon = iconSrc && (
        <img
            className={classNames(iconClassName, styles.icon)}
            draggable={false}
            src={iconSrc}
            height={iconHeight}
            width={iconWidth}
        />
    );

    return (
        <span
            className={classNames(
                styles.outlinedButton,
                className
            )}
            role="button"
            tabIndex={disabled ? -1 : 0}
            onClick={onClick}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyDown={handleKeyDown}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyUp={handleKeyUp}
            {...props}
        >
            {icon}
            <div className={styles.content}>{children}</div>
        </span>
    );
};

ButtonComponent.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    disabled: PropTypes.bool,
    iconClassName: PropTypes.string,
    iconSrc: PropTypes.string,
    iconHeight: PropTypes.number,
    iconWidth: PropTypes.number,
    onClick: PropTypes.func
};

export default ButtonComponent;
