import PropTypes from 'prop-types';
import React from 'react';
import classNames from 'classnames';
import Menu from '../../containers/menu.jsx';
import {MenuItem as BaseMenuItem, Submenu} from '../menu/menu.jsx';
import Button from '../button/button.jsx';

import aboutIcon from './icon--about.svg';
import fileIcon from './icon--file.svg';
import editIcon from './icon--edit.svg';
import settingsIcon from './icon--settings.svg';
import addonsIcon from './addons.svg';
import advancedIcon from './tw-advanced.svg';
import errorIcon from './tw-error.svg';
import desktopIcon from './tw-desktop-icon.svg';
import remixIcon from './icon--remix.svg';
import styles from './menu-bar.css';
import settingsStyles from './settings-menu.css';

const MenuBarMenu = ({
    children,
    className,
    open = true,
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

// Keep the existing React Menu/Dropdown behavior local to the menu bar.
class Dropdown extends React.Component {
    constructor (props) {
        super(props);
        this.element = React.createRef();
        this.handleOutside = this.handleOutside.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleToggle = this.handleToggle.bind(this);
    }
    componentDidMount () {
        document.addEventListener('mousedown', this.handleOutside);
        document.addEventListener('touchstart', this.handleOutside);
    }
    componentDidUpdate () {
        if (this.props.open && this.pendingMenuFocus) {
            const menu = this.element.current.querySelector('ul');
            const buttons = menu ? [...menu.querySelectorAll('button:not(:disabled), a[href]')]
                .filter(button => button.closest('ul') === menu && button.getClientRects().length > 0) : [];
            const next = this.pendingMenuFocus === 'last' ? buttons[buttons.length - 1] : buttons[0];
            this.pendingMenuFocus = null;
            if (next) next.focus();
        }
    }
    componentWillUnmount () {
        document.removeEventListener('mousedown', this.handleOutside);
        document.removeEventListener('touchstart', this.handleOutside);
    }
    handleOutside (event) {
        if (this.props.open && !this.element.current.contains(event.target)) this.props.onClose();
    }
    handleToggle () {
        if (this.props.open) this.props.onClose();
        else this.props.onOpen();
    }
    handleKeyDown (event) {
        const root = this.element.current;
        if (event.target.closest('dialog, [role="dialog"], input, textarea, select, [contenteditable="true"]')) {
            return;
        }
        if (event.key === 'Escape' && this.props.open) {
            event.stopPropagation();
            this.props.onClose();
            root.querySelector('button').focus();
        } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            if (!this.props.open) {
                this.pendingMenuFocus = event.key === 'ArrowUp' || event.key === 'End' ? 'last' : 'first';
                this.props.onOpen();
                return;
            }
            const menu = event.target.closest('ul') || root.querySelector('ul');
            if (!menu || !root.contains(menu)) return;
            const buttons = [...menu.querySelectorAll('button:not(:disabled), a[href]')]
                .filter(button => button.closest('ul') === menu && button.getClientRects().length > 0);
            const index = buttons.indexOf(document.activeElement);
            let next;
            if (event.key === 'Home' || (index === -1 && event.key === 'ArrowDown')) next = 0;
            else if (event.key === 'End' || index === -1) next = buttons.length - 1;
            else next = (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
            if (buttons[next]) buttons[next].focus();
        }
    }
    render () {
        const {children, open, place} = this.props;
        const [trigger, ...content] = React.Children.toArray(children);
        return (
            <div
                className={styles.dropdown}
                ref={this.element}
                onKeyDown={this.handleKeyDown}
            >
                {React.cloneElement(trigger, {
                    'aria-haspopup': 'menu',
                    'aria-expanded': open,
                    'onClick': this.handleToggle
                })}
                {open && <div className={classNames(styles.menuBarMenu, styles[place])}>{content}</div>}
            </div>
        );
    }
}

Dropdown.propTypes = {
    children: PropTypes.node,
    onClose: PropTypes.func.isRequired,
    onOpen: PropTypes.func.isRequired,
    open: PropTypes.bool,
    place: PropTypes.oneOf(['left', 'right'])
};
Dropdown.defaultProps = {place: 'right'};

const icons = {
    help: aboutIcon,
    folder_open: fileIcon,
    edit: editIcon,
    settings: settingsIcon,
    extension: addonsIcon,
    tune: advancedIcon,
    warning: errorIcon,
    desktop_windows: desktopIcon,
    sync: remixIcon
};
const MenuIcon = ({name}) => (icons[name] ? (
    <img
        className={styles.menuIcon}
        src={icons[name]}
        alt=""
        draggable={false}
    />
) : null);
MenuIcon.propTypes = {name: PropTypes.string};

const MenuButton = ({children, className, icon, ...props}) => (
    <Button
        className={classNames(styles.menuTrigger, className)}
        {...props}
    >
        {icon && <MenuIcon name={icon} />}
        {children}
    </Button>
);
MenuButton.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    icon: PropTypes.string
};

const MenuItem = ({children, className, disabled, selected, onClick}) => (
    <BaseMenuItem className={classNames(styles.actionItem, className)}>
        <Button
            className={styles.menuAction}
            disabled={disabled}
            {...(typeof selected === 'boolean' ? {'aria-pressed': selected} : {})}
            onClick={onClick}
        >
            {typeof selected === 'boolean' && <span
                className={styles.selectionMark}
                aria-hidden="true"
            >
                {selected ? '✓' : ''}
            </span>}
            {children}
        </Button>
    </BaseMenuItem>
);
MenuItem.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    disabled: PropTypes.bool,
    onClick: PropTypes.func,
    selected: PropTypes.bool
};

const SubmenuItem = ({children, icon, label, isRtl, open, onOpen, onClose}) => (
    <BaseMenuItem
        expanded={open}
        className={styles.actionItem}
    >
        <Button
            className={styles.menuAction}
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={open ? onClose : onOpen}
        >
            {icon}
            <span className={settingsStyles.submenuLabel}>{label}</span>
            <span aria-hidden="true">{isRtl ? '‹' : '›'}</span>
        </Button>
        <Submenu place={isRtl ? 'left' : 'right'}>{children}</Submenu>
    </BaseMenuItem>
);
SubmenuItem.propTypes = {
    children: PropTypes.node,
    icon: PropTypes.node,
    isRtl: PropTypes.bool,
    label: PropTypes.node,
    onClose: PropTypes.func,
    onOpen: PropTypes.func,
    open: PropTypes.bool
};
const MenuDivider = () => (<li
    className={styles.menuSeparator}
    role="separator"
/>);

export {Dropdown, MenuButton, MenuDivider, MenuIcon, MenuItem, SubmenuItem};
export default MenuBarMenu;
