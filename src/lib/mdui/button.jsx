import 'mdui/components/button.js';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import makeMduiComponent from './make-component';
import './hit-area.css';

// mdui-button: no custom events (click/focus/blur are standard DOM events).
//
// MD3 hit area: mdui renders the button 40dp tall (2.5rem), below the 48dp
// interactive minimum. The wrapper adds .surge-hit-area so hit-area.css can give it
// an invisible 48dp target without changing the visual size. See that file.
//
// These are BARE class names on purpose: hit-area.css is loaded as global (non-Module)
// CSS, so the selector is not hashed and matches verbatim. webpack.config.js keeps it
// in the first rule's include and out of the CSS Modules rule's; check-a11y.mjs
// asserts both, plus that every class the two lists share actually lines up.
const MduiButton = makeMduiComponent('mdui-button', {
    displayName: 'MduiButton',
    // A text button is already wider than 48dp, so only its height needs extending;
    // --text tells hit-area.css not to widen it further and overlap its neighbours.
    mapClassName: className => classNames('surge-hit-area', 'surge-hit-area--text', className),
    propTypes: {
        variant: PropTypes.oneOf(['elevated', 'filled', 'tonal', 'outlined', 'text']),
        fullWidth: PropTypes.bool,
        icon: PropTypes.string,
        endIcon: PropTypes.string,
        href: PropTypes.string,
        disabled: PropTypes.bool,
        loading: PropTypes.bool
    }
});

export default MduiButton;
