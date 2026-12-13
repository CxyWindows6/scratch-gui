import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';

import Menu, {MenuItem} from '../menu/menu.jsx';

import styles from './add-asset-button.css';

/*
 * Compact labelled add button for the target pane header.
 *
 * Stage 2 slice D replaces the floating action menus with two inline buttons
 * ("+ Sprite" / "+ Backdrop"). The button keeps the four existing add actions
 * (library, paint, surprise, upload) reachable from a small dropdown so the
 * old action menu behaviour is not lost.
 */
const AddAssetButton = props => {
    const {className, label, menuItems, menuPlace, title} = props;
    const [open, setOpen] = React.useState(false);
    const rootRef = React.useRef(null);

    React.useEffect(() => {
        if (!open) return;
        const handlePointerDown = event => {
            if (rootRef.current && !rootRef.current.contains(event.target)) {
                setOpen(false);
            }
        };
        const handleKeyDown = event => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('touchstart', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('touchstart', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    const handleToggle = React.useCallback(() => {
        setOpen(previousOpen => !previousOpen);
    }, []);
    const items = menuItems.map(item => ({
        ...item,
        handleClick: event => {
            setOpen(false);
            if (item.handleClick) item.handleClick(event);
        }
    }));

    return (
        <div
            className={classNames(styles.addAssetButton, className)}
            ref={rootRef}
        >
            <button
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label={title}
                className={styles.button}
                title={title}
                type="button"
                onClick={handleToggle}
            >
                <span
                    aria-hidden="true"
                    className={styles.plus}
                >
                    {'+'}
                </span>
                <span className={styles.label}>{label}</span>
            </button>
            {open ? (
                <Menu
                    className={styles.menu}
                    place={menuPlace}
                >
                    {items.map(item => (
                        <MenuItem
                            key={item.key}
                            onClick={item.handleClick}
                        >
                            {item.label}
                        </MenuItem>
                    ))}
                </Menu>
            ) : null}
        </div>
    );
};

AddAssetButton.propTypes = {
    className: PropTypes.string,
    label: PropTypes.node.isRequired,
    menuItems: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        label: PropTypes.node.isRequired,
        handleClick: PropTypes.func
    })).isRequired,
    menuPlace: PropTypes.oneOf(['left', 'right']),
    title: PropTypes.string
};

AddAssetButton.defaultProps = {
    menuPlace: 'left'
};

export default AddAssetButton;
