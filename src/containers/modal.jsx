import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';

import ModalComponent from '../components/modal/modal.jsx';

const Modal = props => {
    const {
        shouldCloseOnEsc,
        shouldCloseOnOverlayClick,
        onRequestClose,
        ...rest
    } = props;
    return (
        <ModalComponent
            {...rest}
            // eslint-disable-next-line react/jsx-no-bind
            onRequestClose={() => {
                if (onRequestClose) {
                    onRequestClose();
                }
            }}
            shouldCloseOnEsc={shouldCloseOnEsc}
            shouldCloseOnOverlayClick={shouldCloseOnOverlayClick}
        />
    );
};

Modal.propTypes = {
    id: PropTypes.string.isRequired,
    isRtl: PropTypes.bool,
    onRequestClose: PropTypes.func,
    onRequestOpen: PropTypes.func,
    shouldCloseOnEsc: PropTypes.bool,
    shouldCloseOnOverlayClick: PropTypes.bool
};

Modal.defaultProps = {
    shouldCloseOnEsc: true,
    shouldCloseOnOverlayClick: true
};

const mapStateToProps = state => ({
    isRtl: state.locales.isRtl
});

export default connect(
    mapStateToProps
)(Modal);
