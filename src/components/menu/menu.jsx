import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';

import styles from './menu.css';

const MenuComponent = ({
    className = '',
    children,
    componentRef,
    place = 'right'
}) => (
    <ul
        className={classNames(
            styles.menu,
            className,
            {
                [styles.left]: place === 'left',
                [styles.right]: place === 'right'
            }
        )}
        ref={componentRef}
    >
        {children}
    </ul>
);

MenuComponent.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    componentRef: PropTypes.func,
    place: PropTypes.oneOf(['left', 'right'])
};


const Submenu = ({children, className, place, ...props}) => (
    <div
        className={classNames(
            styles.submenu,
            className,
            {
                [styles.left]: place === 'left',
                [styles.right]: place === 'right'
            }
        )}
    >
        <MenuComponent
            place={place}
            {...props}
        >
            {children}
        </MenuComponent>
    </div>
);

Submenu.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    place: PropTypes.oneOf(['left', 'right'])
};

const noop = () => {};

const MenuItem = ({
    children,
    className,
    disabled = false,
    expanded = false,
    onClick
}) => {
    // Native-button keyboard semantics (Enter on keydown, Space on keyup),
    // only when this item actually activates something. Parent items that
    // only open a Submenu have no onClick and keep mouse-hover behaviour.
    const handleKeyDown = event => {
        if (event.repeat || disabled || !onClick) return;
        if (event.target !== event.currentTarget) return;
        if (event.key === ' ') {
            event.preventDefault();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            onClick(event);
        }
    };
    const handleKeyUp = event => {
        if (disabled || !onClick) return;
        if (event.target !== event.currentTarget) return;
        if (event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            onClick(event);
        }
    };
    return (
        <li
            className={classNames(
                styles.menuItem,
                styles.hoverable,
                className,
                {[styles.expanded]: expanded},
                {[styles.disabled]: disabled}
            )}
            role="menuitem"
            tabIndex={-1}
            aria-disabled={disabled || null}
            onClick={disabled ? noop : onClick}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyDown={handleKeyDown}
            // eslint-disable-next-line react/jsx-no-bind
            onKeyUp={handleKeyUp}
        >
            {children}
        </li>
    );
};

MenuItem.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    disabled: PropTypes.bool,
    expanded: PropTypes.bool,
    onClick: PropTypes.func
};


const addDividerClassToFirstChild = (child, id) => (
    child && React.cloneElement(child, {
        className: classNames(
            child.className,
            {[styles.menuSection]: id === 0}
        ),
        key: id
    })
);

const MenuSection = ({children}) => (
    <React.Fragment>{
        React.Children.map(children, addDividerClassToFirstChild)
    }</React.Fragment>
);

MenuSection.propTypes = {
    children: PropTypes.node
};

export {
    MenuComponent as default,
    MenuItem,
    MenuSection,
    Submenu
};
