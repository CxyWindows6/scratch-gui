import 'mdui/components/button-icon.js';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import makeMduiComponent from './make-component';
import './hit-area.css';

// mdui-icon-button (custom element: <mdui-button-icon>): emits 'change' when selectable
//
// MD3 hit area: the control is a 40dp (2.5rem) square, below the 48dp interactive
// minimum. The wrapper adds .surge-hit-area so hit-area.css can extend the target
// invisibly to 48dp on both axes. See that file, and the note in button.jsx about why
// these are bare names (hit-area.css is global, non-Module CSS).
const MduiIconButton = makeMduiComponent('mdui-button-icon', {
    displayName: 'MduiIconButton',
    mapClassName: className => classNames('surge-hit-area', 'surge-hit-area--icon', className),
    events: {
        onChange: 'change'
    },
    propTypes: {
        icon: PropTypes.string,
        selectedIcon: PropTypes.string,
        selected: PropTypes.bool,
        selectable: PropTypes.bool,
        disabled: PropTypes.bool,
        loading: PropTypes.bool,
        variant: PropTypes.oneOf(['standard', 'filled', 'tonal', 'outlined'])
    }
});

export default MduiIconButton;
