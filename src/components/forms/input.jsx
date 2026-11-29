import PropTypes from 'prop-types';
import React from 'react';
import classNames from 'classnames';

import styles from './input.css';

const Input = props => {
    const {small, inputRef, ...componentProps} = props;
    return (
        <input
            {...componentProps}
            ref={inputRef}
            className={classNames(
                styles.inputForm,
                props.className,
                {
                    [styles.inputSmall]: small
                }
            )}
        />
    );
};

Input.propTypes = {
    className: PropTypes.string,
    inputRef: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    small: PropTypes.bool
};

Input.defaultProps = {
    small: false
};

export default Input;
