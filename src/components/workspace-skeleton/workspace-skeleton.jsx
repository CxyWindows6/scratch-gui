import React from 'react';
import {FormattedMessage} from 'react-intl';

import styles from './workspace-skeleton.css';

const WorkspaceSkeleton = () => (
    <div
        aria-busy="true"
        className={styles.skeleton}
        role="status"
    >
        <div className={styles.header}>
            <FormattedMessage
                defaultMessage="Loading project…"
                description="Right workspace loading skeleton status"
                id="tw.workspace.loading"
            />
        </div>
        <div className={styles.body}>
            <div className={`${styles.block} ${styles.sidebar}`} />
            <div className={`${styles.block} ${styles.canvas}`} />
            <div className={`${styles.block} ${styles.stage}`} />
        </div>
    </div>
);

export default WorkspaceSkeleton;
