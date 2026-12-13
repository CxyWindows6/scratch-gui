import PropTypes from 'prop-types';
import React from 'react';
import classNames from 'classnames';
import TWRenderRecoloredImage from '../../lib/tw-recolor/render.jsx';
import styles from './icon-button.css';

const IconButton = ({
    img,
    disabled,
    className,
    title,
    onClick,
    ...props
}) => {
    // Native-button keyboard semantics (Enter on keydown, Space on keyup).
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
    return (
        <div
            className={classNames(
                styles.container,
                className,
                disabled ? styles.disabled : null
            )}
            role="button"
            tabIndex={disabled ? -1 : 0}
            onClick={disabled ? null : onClick}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyDown={handleKeyDown}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyUp={handleKeyUp}
            {...props}
        >
            <TWRenderRecoloredImage
                className={styles.icon}
                draggable={false}
                alt=""
                src={img}
            />
            <div className={styles.title}>
                {title}
            </div>
        </div>
    );
};

IconButton.propTypes = {
    className: PropTypes.string,
    disabled: PropTypes.bool,
    img: PropTypes.oneOfType([PropTypes.func, PropTypes.string]),
    onClick: PropTypes.func.isRequired,
    title: PropTypes.node.isRequired
};

export default IconButton;
