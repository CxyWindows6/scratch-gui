import PropTypes from 'prop-types';
import React from 'react';
import classNames from 'classnames';
import bindAll from 'lodash.bindall';

import Menu from '../../containers/menu.jsx';

import styles from './menu-bar.css';

/**
 * The menu bar label anchor and its dropdown.
 *
 * The structure and look are the official TurboWarp ones. On top of that this
 * label owns the keyboard support the Surge Editor build promises: Escape
 * closes the menu and returns focus to the label, and the arrow / Home / End
 * keys walk the visible menu items, including the items of an open submenu.
 */

// Keys that belong to the focused control or dialog must never be swallowed by
// menu navigation.
const PROTECTED_SELECTOR = 'dialog, [role="dialog"], input, textarea, select, [contenteditable="true"]';
const NAVIGATION_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

// Only real, visible, enabled controls are keyboard stops.
const focusableItems = menu => [...menu.querySelectorAll(
    'button:not(:disabled), a[href], [role="menuitem"]:not([aria-disabled="true"])'
)]
    .filter(item => item.closest('ul') === menu && item.getClientRects().length > 0);

class MenuLabel extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleClick',
            'handleKeyDown',
            'handleKeyUp',
            'handleMouseUp',
            'menuRef'
        ]);
        // Set while a keyboard request waits for the menu to mount, so the focus
        // request survives the React commit instead of being lost.
        this.pendingMenuFocus = null;
    }
    componentDidMount () {
        if (this.props.open) this.addListeners();
    }
    componentDidUpdate (prevProps) {
        const wasOpen = Boolean(prevProps && prevProps.open);
        if (this.props.open && !wasOpen) this.addListeners();
        if (!this.props.open && wasOpen) this.removeListeners();
        if (this.props.open && this.pendingMenuFocus) {
            const menu = this.menuEl ? this.menuEl.querySelector('ul') : null;
            const items = menu ? focusableItems(menu) : [];
            const next = this.pendingMenuFocus === 'last' ? items[items.length - 1] : items[0];
            this.pendingMenuFocus = null;
            if (next) next.focus();
        }
    }
    componentWillUnmount () {
        this.removeListeners();
    }
    addListeners () {
        if (typeof document.addEventListener === 'function') {
            document.addEventListener('mouseup', this.handleMouseUp);
        }
    }
    removeListeners () {
        if (typeof document.removeEventListener === 'function') {
            document.removeEventListener('mouseup', this.handleMouseUp);
        }
    }
    handleClick (e) {
        // this is a bit sketchy, but we want to allow clicking on the menu itself and the images
        // and text directly inside it, but not the items inside the menu, which are under the button
        // in the DOM.
        if (e.target.closest('div') === this.menuEl) {
            if (this.props.open) {
                this.props.onClose();
            } else {
                this.props.onOpen();
            }
        }
    }
    handleMouseUp (e) {
        if (this.props.open && !this.menuEl.contains(e.target)) {
            this.props.onClose();
        }
    }
    handleKeyUp (event) {
        // Native-button Space activation for the trigger itself. MenuItem
        // handles its own keyup; here we only claim Space pressed on the
        // trigger root, mirroring the Enter path in handleKeyDown.
        if (event.key !== ' ') return;
        if (event.target !== this.menuEl) return;
        event.preventDefault();
        event.stopPropagation();
        if (this.props.open) {
            this.props.onClose();
        } else {
            this.props.onOpen();
        }
    }
    handleKeyDown (event) {
        const target = event.target;
        if (target.closest && target.closest(PROTECTED_SELECTOR)) {
            return;
        }
        const root = this.menuEl;
        if (!root) return;
        const {key} = event;
        if (key === 'Escape') {
            if (!this.props.open) return;
            event.stopPropagation();
            this.props.onClose();
            if (root.focus) root.focus();
            return;
        }
        // Toggle the menu from the trigger with Enter/Space, like a button.
        if (target === root && (key === 'Enter' || key === ' ')) {
            if (event.repeat) return;
            event.preventDefault();
            event.stopPropagation();
            if (key === ' ') return; // Space activates on keyup, see handleKeyUp
            if (this.props.open) {
                this.props.onClose();
            } else {
                this.props.onOpen();
            }
            return;
        }
        if (!NAVIGATION_KEYS.includes(key)) return;
        event.preventDefault();
        if (!this.props.open) {
            this.pendingMenuFocus = key === 'ArrowUp' || key === 'End' ? 'last' : 'first';
            this.props.onOpen();
            return;
        }
        const menu = target.closest('ul') || root.querySelector('ul');
        if (!menu || !root.contains(menu)) return;
        const items = focusableItems(menu);
        const index = items.indexOf(document.activeElement);
        let next;
        if (key === 'Home' || (index === -1 && key === 'ArrowDown')) next = 0;
        else if (key === 'End' || index === -1) next = items.length - 1;
        else next = (index + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        if (items[next]) items[next].focus();
    }
    menuRef (c) {
        this.menuEl = c;
    }
    render () {
        return (
            <div
                className={classNames(styles.menuBarItem, styles.hoverable, {[styles.active]: this.props.open})}
                role="button"
                tabIndex={0}
                aria-haspopup="menu"
                aria-expanded={Boolean(this.props.open)}
                onClick={this.handleClick}
                onKeyDown={this.handleKeyDown}
                onKeyUp={this.handleKeyUp}
                ref={this.menuRef}
            >
                {this.props.children}
            </div>
        );
    }
}

MenuLabel.propTypes = {
    children: PropTypes.node,
    onClose: PropTypes.func.isRequired,
    onOpen: PropTypes.func.isRequired,
    open: PropTypes.bool
};

const MenuBarMenu = ({
    children,
    className,
    open,
    place = 'right'
}) => (
    <div className={className}>
        <Menu
            open={open}
            place={place}
        >
            {children}
        </Menu>
    </div>
);

MenuBarMenu.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    open: PropTypes.bool,
    place: PropTypes.oneOf(['left', 'right'])
};

export {MenuLabel};
export default MenuBarMenu;
