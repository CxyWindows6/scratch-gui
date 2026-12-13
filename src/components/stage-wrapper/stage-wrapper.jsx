import PropTypes from 'prop-types';
import React from 'react';
import classNames from 'classnames';
import VM from 'scratch-vm';

import Box from '../box/box.jsx';
import StageHeader from '../../containers/stage-header.jsx';
import Stage from '../../containers/stage.jsx';
import Loader from '../loader/loader.jsx';

import styles from './stage-wrapper.css';

const StageWrapperComponent = function (props) {
    const {
        isEmbedded,
        isFullScreen,
        isRtl,
        isRendererSupported,
        loading,
        vm
    } = props;

    // Stage 2 fluid stage: the stage column owns the width, so measure the
    // canvas slot and let Stage derive a 4:3 (or custom-aspect) size from it.
    // The observer only reports width changes; ResizeObserver also fires for
    // height changes caused by our own children, which would otherwise loop.
    const stageCanvasWrapperRef = React.useRef(null);
    const lastNonZeroWidth = React.useRef(0);
    const [availableWidth, setAvailableWidth] = React.useState(0);

    React.useLayoutEffect(() => {
        if (isFullScreen) {
            // Fullscreen/player sizing comes from the viewport, not this slot.
            return;
        }
        const wrapper = stageCanvasWrapperRef.current;
        if (!wrapper) {
            return;
        }
        const measure = () => {
            const width = Math.max(0, wrapper.clientWidth);
            if (width > 0) lastNonZeroWidth.current = width;
            const nextWidth = width > 0 ? width : lastNonZeroWidth.current;
            setAvailableWidth(previous => (previous === nextWidth ? previous : nextWidth));
        };
        measure();
        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', measure);
            return () => window.removeEventListener('resize', measure);
        }
        const observer = new ResizeObserver(measure);
        observer.observe(wrapper);
        return () => observer.disconnect();
    }, [isFullScreen]);

    return (
        <Box
            className={classNames(
                styles.stageWrapper,
                {
                    [styles.embedded]: isEmbedded,
                    [styles.fullScreen]: isFullScreen,
                    [styles.loading]: loading,
                    [styles.offsetControls]: !(isEmbedded || isFullScreen)
                }
            )}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <Box className={styles.stageMenuWrapper}>
                <StageHeader vm={vm} />
            </Box>
            <Box
                className={styles.stageCanvasWrapper}
                componentRef={stageCanvasWrapperRef}
            >
                {
                    isRendererSupported ?
                        <Stage
                            availableWidth={availableWidth}
                            vm={vm}
                        /> :
                        null
                }
            </Box>
            {loading ? (
                <Loader isFullScreen={isFullScreen} />
            ) : null}
        </Box>
    );
};

StageWrapperComponent.propTypes = {
    isEmbedded: PropTypes.bool,
    isFullScreen: PropTypes.bool,
    isRendererSupported: PropTypes.bool.isRequired,
    isRtl: PropTypes.bool.isRequired,
    loading: PropTypes.bool,
    vm: PropTypes.instanceOf(VM).isRequired
};

export default StageWrapperComponent;
