import PropTypes from 'prop-types';
import React from 'react';

const ButtonComponent = ({
    className,
    disabled,
    iconClassName,
    iconSrc,
    iconWidth,
    iconHeight,
    onClick,
    children,
    style,
    ...props
}) => (
    <button
        type="button"
        className={className}
        style={className ? style : {
            alignItems: 'center',
            borderRadius: '0.25rem',
            display: 'inline-flex',
            gap: '0.5rem',
            ...style
        }}
        disabled={disabled}
        onClick={onClick}
        {...props}
    >
        {iconSrc && (
            <img
                alt=""
                className={iconClassName}
                draggable={false}
                src={iconSrc}
                height={iconHeight || 24}
                width={iconWidth}
            />
        )}
        {children}
    </button>
);

ButtonComponent.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    disabled: PropTypes.bool,
    iconClassName: PropTypes.string,
    iconSrc: PropTypes.string,
    iconHeight: PropTypes.number,
    iconWidth: PropTypes.number,
    onClick: PropTypes.func,
    style: PropTypes.object
};

export default ButtonComponent;
