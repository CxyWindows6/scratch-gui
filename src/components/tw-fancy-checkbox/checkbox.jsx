import React from 'react';
import PropTypes from 'prop-types';

const FancyCheckbox = props => (
    <input
        {...props}
        type="checkbox"
    />
);

FancyCheckbox.propTypes = {
    checked: PropTypes.bool,
    className: PropTypes.string,
    disabled: PropTypes.bool,
    onChange: PropTypes.func
};

export default FancyCheckbox;
