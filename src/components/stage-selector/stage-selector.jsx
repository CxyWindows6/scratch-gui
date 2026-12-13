import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage} from 'react-intl';

import Box from '../box/box.jsx';
import styles from './stage-selector.css';

const StageSelector = props => {
    const {
        backdropCount,
        containerRef,
        dragOver,
        selected,
        raised,
        receivedBlocks,
        url,
        onClick,
        onMouseEnter,
        onMouseLeave,
        ...componentProps
    } = props;
    return (
        <div className={styles.stageSelectorOuter}>
            <Box
                className={classNames(styles.stageSelector, {
                    [styles.isSelected]: selected,
                    [styles.raised]: raised || dragOver,
                    [styles.receivedBlocks]: receivedBlocks
                })}
                componentRef={containerRef}
                onClick={onClick}
                onMouseEnter={onMouseEnter}
                onMouseLeave={onMouseLeave}
                tabIndex={0}
                role="button"
                // eslint-disable-next-line react/jsx-no-bind
                onKeyDown={event => {
                    if (event.repeat) return;
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        event.stopPropagation();
                        if (onClick) onClick(event);
                    }
                }}
                {...componentProps}
            >
                <div className={styles.header}>
                    <div className={styles.headerTitle}>
                        <FormattedMessage
                            defaultMessage="Stage"
                            description="Label for the stage in the stage selector"
                            id="gui.stageSelector.stage"
                        />
                    </div>
                </div>
                {url ? (
                    <img
                        className={styles.costumeCanvas}
                        src={url}
                        draggable={false}
                    />
                ) : null}
                <div className={styles.label}>
                    <FormattedMessage
                        defaultMessage="Backdrops"
                        description="Label for the backdrops in the stage selector"
                        id="gui.stageSelector.backdrops"
                    />
                </div>
                <div className={styles.count}>{backdropCount}</div>
            </Box>
        </div>
    );
};

StageSelector.propTypes = {
    backdropCount: PropTypes.number.isRequired,
    containerRef: PropTypes.func,
    dragOver: PropTypes.bool,
    onClick: PropTypes.func,
    onMouseEnter: PropTypes.func,
    onMouseLeave: PropTypes.func,
    raised: PropTypes.bool.isRequired,
    receivedBlocks: PropTypes.bool.isRequired,
    selected: PropTypes.bool.isRequired,
    url: PropTypes.string
};

export default StageSelector;
