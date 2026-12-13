import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';

import Box from '../box/box.jsx';
import SpriteInfo from '../../containers/sprite-info.jsx';
import SpriteList from './sprite-list.jsx';
import AddAssetButton from './add-asset-button.jsx';
import {STAGE_DISPLAY_SIZES} from '../../lib/layout-constants';
import {isRtl} from '@turbowarp/scratch-l10n';

import styles from './sprite-selector.css';

const messages = defineMessages({
    addSpriteFromLibrary: {
        id: 'gui.spriteSelector.addSpriteFromLibrary',
        description: 'Button to add a sprite in the target pane from library',
        defaultMessage: 'Choose a Sprite'
    },
    addSpriteFromPaint: {
        id: 'gui.spriteSelector.addSpriteFromPaint',
        description: 'Button to add a sprite in the target pane from paint',
        defaultMessage: 'Paint'
    },
    addSpriteFromSurprise: {
        id: 'gui.spriteSelector.addSpriteFromSurprise',
        description: 'Button to add a random sprite in the target pane',
        defaultMessage: 'Surprise'
    },
    addSpriteFromFile: {
        id: 'gui.spriteSelector.addSpriteFromFile',
        description: 'Button to add a sprite in the target pane from file',
        defaultMessage: 'Upload Sprite'
    },
    addBackdropFromLibrary: {
        id: 'gui.spriteSelector.addBackdropFromLibrary',
        description: 'Button to add a backdrop in the target pane from library',
        defaultMessage: 'Choose a Backdrop'
    },
    addBackdropFromPaint: {
        id: 'gui.stageSelector.addBackdropFromPaint',
        description: 'Button to add a backdrop in the target pane from paint',
        defaultMessage: 'Paint'
    },
    addBackdropFromSurprise: {
        id: 'gui.stageSelector.addBackdropFromSurprise',
        description: 'Button to add a random backdrop in the target pane',
        defaultMessage: 'Surprise'
    },
    addBackdropFromFile: {
        id: 'gui.stageSelector.addBackdropFromFile',
        description: 'Button to add a backdrop in the target pane from file',
        defaultMessage: 'Upload Backdrop'
    }
});

const spriteFileAccept = '.svg, .png, .bmp, .jpg, .jpeg, .jfif, .webp, .sprite2, .sprite3, .gif';
const backdropFileAccept = '.svg, .png, .bmp, .jpg, .jpeg, .jfif, .webp, .gif';

const SpriteSelectorComponent = function (props) {
    const {
        backdropFileInput,
        editingTarget,
        hoveredTarget,
        intl,
        onChangeSpriteDirection,
        onChangeSpriteName,
        onChangeSpriteRotationStyle,
        onChangeSpriteSize,
        onChangeSpriteVisibility,
        onChangeSpriteX,
        onChangeSpriteY,
        onBackdropFileUpload,
        onBackdropFileUploadClick,
        onDrop,
        onDeleteSprite,
        onDuplicateSprite,
        onEmptyBackdropClick,
        onExportSprite,
        onFileUploadClick,
        onNewBackdropClick,
        onNewSpriteClick,
        onPaintSpriteClick,
        onSelectSprite,
        onSpriteUpload,
        onSurpriseBackdropClick,
        onSurpriseSpriteClick,
        raised,
        selectedId,
        spriteFileInput,
        spriteInfoRef,
        sprites,
        stageSize,
        ...componentProps
    } = props;
    let selectedSprite = sprites[selectedId];
    let spriteInfoDisabled = false;
    if (typeof selectedSprite === 'undefined') {
        selectedSprite = {};
        spriteInfoDisabled = true;
    }

    const menuPlace = isRtl(intl.locale) ? 'right' : 'left';
    const spriteMenuItems = [
        {
            key: 'library',
            label: intl.formatMessage(messages.addSpriteFromLibrary),
            handleClick: onNewSpriteClick
        },
        {
            key: 'paint',
            label: intl.formatMessage(messages.addSpriteFromPaint),
            handleClick: onPaintSpriteClick
        },
        {
            key: 'surprise',
            label: intl.formatMessage(messages.addSpriteFromSurprise),
            handleClick: onSurpriseSpriteClick
        },
        {
            key: 'file',
            label: intl.formatMessage(messages.addSpriteFromFile),
            handleClick: onFileUploadClick
        }
    ];
    const backdropMenuItems = [
        {
            key: 'library',
            label: intl.formatMessage(messages.addBackdropFromLibrary),
            handleClick: onNewBackdropClick
        },
        {
            key: 'paint',
            label: intl.formatMessage(messages.addBackdropFromPaint),
            handleClick: onEmptyBackdropClick
        },
        {
            key: 'surprise',
            label: intl.formatMessage(messages.addBackdropFromSurprise),
            handleClick: onSurpriseBackdropClick
        },
        {
            key: 'file',
            label: intl.formatMessage(messages.addBackdropFromFile),
            handleClick: onBackdropFileUploadClick
        }
    ];
    const headerActions = (
        <React.Fragment>
            <AddAssetButton
                label={(
                    <FormattedMessage
                        defaultMessage="Sprite"
                        description="Sprite info label"
                        id="gui.SpriteInfo.sprite"
                    />
                )}
                menuItems={spriteMenuItems}
                menuPlace={menuPlace}
                title={intl.formatMessage(messages.addSpriteFromLibrary)}
            />
            <AddAssetButton
                label={intl.formatMessage({
                    id: 'gui.stageSelector.backdrops',
                    defaultMessage: 'Backdrops',
                    description: 'Label for the backdrops in the stage selector'
                })}
                menuItems={backdropMenuItems}
                menuPlace={menuPlace}
                title={intl.formatMessage(messages.addBackdropFromLibrary)}
            />
        </React.Fragment>
    );

    return (
        <Box
            className={styles.spriteSelector}
            {...componentProps}
        >

            <SpriteInfo
                componentRef={spriteInfoRef}
                direction={selectedSprite.direction}
                disabled={spriteInfoDisabled}
                headerActions={headerActions}
                name={selectedSprite.name}
                rotationStyle={selectedSprite.rotationStyle}
                size={selectedSprite.size}
                stageSize={stageSize}
                visible={selectedSprite.visible}
                x={selectedSprite.x}
                y={selectedSprite.y}
                onChangeDirection={onChangeSpriteDirection}
                onChangeName={onChangeSpriteName}
                onChangeRotationStyle={onChangeSpriteRotationStyle}
                onChangeSize={onChangeSpriteSize}
                onChangeVisibility={onChangeSpriteVisibility}
                onChangeX={onChangeSpriteX}
                onChangeY={onChangeSpriteY}
            />

            <SpriteList
                editingTarget={editingTarget}
                hoveredTarget={hoveredTarget}
                items={Object.keys(sprites).map(id => sprites[id])}
                raised={raised}
                selectedId={selectedId}
                onDeleteSprite={onDeleteSprite}
                onDrop={onDrop}
                onDuplicateSprite={onDuplicateSprite}
                onExportSprite={onExportSprite}
                onSelectSprite={onSelectSprite}
            />
            <input
                accept={spriteFileAccept}
                className={styles.fileInput}
                multiple
                ref={spriteFileInput}
                type="file"
                onChange={onSpriteUpload}
            />
            <input
                accept={backdropFileAccept}
                className={styles.fileInput}
                multiple
                ref={backdropFileInput}
                type="file"
                onChange={onBackdropFileUpload}
            />
        </Box>
    );
};

SpriteSelectorComponent.propTypes = {
    backdropFileInput: PropTypes.func,
    editingTarget: PropTypes.string,
    hoveredTarget: PropTypes.shape({
        hoveredSprite: PropTypes.string,
        receivedBlocks: PropTypes.bool
    }),
    intl: intlShape.isRequired,
    onChangeSpriteDirection: PropTypes.func,
    onChangeSpriteName: PropTypes.func,
    onChangeSpriteRotationStyle: PropTypes.func,
    onChangeSpriteSize: PropTypes.func,
    onChangeSpriteVisibility: PropTypes.func,
    onChangeSpriteX: PropTypes.func,
    onChangeSpriteY: PropTypes.func,
    onBackdropFileUpload: PropTypes.func,
    onBackdropFileUploadClick: PropTypes.func,
    onDeleteSprite: PropTypes.func,
    onDrop: PropTypes.func,
    onEmptyBackdropClick: PropTypes.func,
    onNewBackdropClick: PropTypes.func,
    onDuplicateSprite: PropTypes.func,
    onExportSprite: PropTypes.func,
    onFileUploadClick: PropTypes.func,
    onNewSpriteClick: PropTypes.func,
    onPaintSpriteClick: PropTypes.func,
    onSelectSprite: PropTypes.func,
    onSpriteUpload: PropTypes.func,
    onSurpriseBackdropClick: PropTypes.func,
    onSurpriseSpriteClick: PropTypes.func,
    raised: PropTypes.bool,
    selectedId: PropTypes.string,
    spriteFileInput: PropTypes.func,
    spriteInfoRef: PropTypes.func,
    sprites: PropTypes.shape({
        id: PropTypes.shape({
            costume: PropTypes.shape({
                url: PropTypes.string,
                name: PropTypes.string.isRequired,
                bitmapResolution: PropTypes.number.isRequired,
                rotationCenterX: PropTypes.number.isRequired,
                rotationCenterY: PropTypes.number.isRequired
            }),
            name: PropTypes.string.isRequired,
            order: PropTypes.number.isRequired
        })
    }),
    stageSize: PropTypes.oneOf(Object.keys(STAGE_DISPLAY_SIZES)).isRequired
};

export default injectIntl(SpriteSelectorComponent);
