import {defineMessages, FormattedMessage} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';

import Box from '../box/box.jsx';
import Modal from '../../containers/modal.jsx';
import {MduiTextField, MduiButton, MduiRadioGroup, MduiRadio, MduiCheckbox} from '../../lib/mdui';

import styles from './prompt.css';
import {SCRATCH_MAX_CLOUD_VARIABLES} from '../../lib/tw-cloud-limits.js';
import isScratchDesktop from '../../lib/isScratchDesktop.js';


const messages = defineMessages({
    forAllSpritesMessage: {
        defaultMessage: 'For all sprites',
        description: 'Option message when creating a variable for making it available to all sprites',
        id: 'gui.gui.variableScopeOptionAllSprites'
    },
    forThisSpriteMessage: {
        defaultMessage: 'For this sprite only',
        description: 'Option message when creating a varaible for making it only available to the current sprite',
        id: 'gui.gui.variableScopeOptionSpriteOnly'
    },
    cloudVarOptionMessage: {
        defaultMessage: 'Cloud variable (stored on server)',
        description: 'Option message when creating a variable for making it a cloud variable, a variable that is stored on the server', /* eslint-disable-line max-len */
        id: 'gui.gui.cloudVariableOption'
    },
    availableToAllSpritesMessage: {
        defaultMessage: 'This variable will be available to all sprites.',
        description: 'A message that displays in a variable modal when the stage is selected indicating ' +
            'that the variable being created will available to all sprites.',
        id: 'gui.gui.variablePromptAllSpritesMessage'
    },
    listAvailableToAllSpritesMessage: {
        defaultMessage: 'This list will be available to all sprites.',
        description: 'A message that displays in a list modal when the stage is selected indicating ' +
            'that the list being created will available to all sprites.',
        id: 'gui.gui.listPromptAllSpritesMessage'
    }
});

const Packager = () => (
    <a
        href="https://packager.turbowarp.org"
        target="_blank"
        rel="noopener noreferrer"
    >
        {/* Should not be translated */}
        {'TurboWarp Packager'}
    </a>
);

/*
    MD3 basic dialog: the title is the dialog headline (rendered by <Modal>),
    the body is one text field plus the variable options, and the actions live
    in the dialog's action bar via slot="action" - the same anatomy as
    slider-prompt and fonts-modal. Dismissive actions are text buttons, the
    confirming action is tonal (MD3 dialog actions); both are right-aligned by
    mdui and share the action bar's 8dp baseline gap.
*/
const PromptComponent = props => (
    // The slot="action" buttons are DIRECT children of <Modal> (i.e. of
    // <mdui-dialog>): mdui resolves a named slot with
    // querySelector(':scope > [slot=...]'), so an action button nested inside
    // the body <Box> would fall into the default slot and lose the MD3 action
    // bar (right alignment, 24dp top padding, 8dp baseline gap).
    <Modal
        className={styles.modalContent}
        contentLabel={props.title}
        onRequestClose={props.onCancel}
        id="promptModal"
    >
        <Box className={styles.body}>
            <MduiTextField
                variant="outlined"
                className={styles.field}
                label={props.label}
                defaultValue={props.defaultValue}
                name={props.label}
                onInput={props.onChange}
                onFocus={props.onFocus}
                onKeyPress={props.onKeyPress}
                ref={el => {
                    // The wrapper forwards the mdui-text-field host element.
                    // defaultValue is a JS-only property on mdui-text-field,
                    // so set it directly on the element.
                    if (el && props.defaultValue && !el.value) {
                        el.value = props.defaultValue;
                    }
                }}
            />
            {props.showVariableOptions ?
                <div className={styles.options}>
                    {props.isStage ?
                        <div className={styles.infoMessage}>
                            {props.showListMessage ? (
                                <FormattedMessage
                                    {...messages.listAvailableToAllSpritesMessage}
                                />
                            ) : (
                                <FormattedMessage
                                    {...messages.availableToAllSpritesMessage}
                                />
                            )}
                        </div> :
                        <MduiRadioGroup
                            value={props.globalSelected ? 'global' : 'local'}
                            onChange={props.onScopeOptionSelection}
                        >
                            <MduiRadio
                                value="global"
                                checked={props.globalSelected}
                            >
                                <FormattedMessage
                                    {...messages.forAllSpritesMessage}
                                />
                            </MduiRadio>
                            <MduiRadio
                                value="local"
                                checked={!props.globalSelected}
                                disabled={props.cloudSelected}
                            >
                                <FormattedMessage
                                    {...messages.forThisSpriteMessage}
                                />
                            </MduiRadio>
                        </MduiRadioGroup>}
                    {props.showCloudOption ?
                        <Box className={styles.cloudOption}>
                            <MduiCheckbox
                                checked={props.cloudSelected && props.canAddCloudVariable}
                                disabled={!props.canAddCloudVariable}
                                onChange={props.onCloudVarOptionChange}
                            >
                                <FormattedMessage
                                    {...messages.cloudVarOptionMessage}
                                />
                            </MduiCheckbox>
                        </Box> : null}
                </div> : null}

            {props.cloudSelected && !props.isAddingCloudVariableScratchSafe && (
                <Box className={styles.infoMessage}>
                    <FormattedMessage
                        // eslint-disable-next-line max-len
                        defaultMessage="If you make this cloud variable, the project will exceed Scratch's limit of {number} variables, and some variables will not function if you upload the project to Scratch."
                        // eslint-disable-next-line max-len
                        description="Warning that appears when adding a new cloud variable will make it exceeded Scratch's cloud variable limit. number will be 10."
                        id="tw.scratchUnsafeCloud"
                        values={{
                            number: SCRATCH_MAX_CLOUD_VARIABLES
                        }}
                    />
                </Box>
            )}

            {props.cloudSelected && props.canAddCloudVariable && (
                <Box className={styles.infoMessage}>
                    {isScratchDesktop() ? (
                        <FormattedMessage
                            // eslint-disable-next-line max-len
                            defaultMessage="In the desktop app, cloud variables sync between all desktop app windows on this computer. Upload the project to Scratch or use a tool like the {packager} for them to sync globally."
                            description="Appears when creating a cloud variable in the desktop app"
                            values={{
                                packager: <Packager />
                            }}
                            id="tw.desktopCloud"
                        />
                    ) : (
                        <FormattedMessage
                            /* eslint-disable-next-line max-len */
                            defaultMessage="Although you can create cloud variables, they won't work unless this project is uploaded to Scratch or converted using a tool like the {packager}."
                            // eslint-disable-next-line max-len
                            description="Reminder that cloud variables may not work when the editor is open. {packager} is replaced with a link to open the TurboWarp Packager, always English."
                            values={{
                                packager: <Packager />
                            }}
                            id="tw.cantUseCloud"
                        />
                    )}
                </Box>
            )}
        </Box>
        <MduiButton
            slot="action"
            variant="text"
            onClick={props.onCancel}
        >
            <FormattedMessage
                defaultMessage="Cancel"
                description="Button in prompt for cancelling the dialog"
                id="gui.prompt.cancel"
            />
        </MduiButton>
        <MduiButton
            slot="action"
            variant="tonal"
            onClick={props.onOk}
        >
            <FormattedMessage
                defaultMessage="OK"
                description="Button in prompt for confirming the dialog"
                id="gui.prompt.ok"
            />
        </MduiButton>
    </Modal>
);

PromptComponent.propTypes = {
    isAddingCloudVariableScratchSafe: PropTypes.bool.isRequired,
    canAddCloudVariable: PropTypes.bool.isRequired,
    cloudSelected: PropTypes.bool.isRequired,
    defaultValue: PropTypes.string,
    globalSelected: PropTypes.bool.isRequired,
    isStage: PropTypes.bool.isRequired,
    showListMessage: PropTypes.bool.isRequired,
    label: PropTypes.string.isRequired,
    onCancel: PropTypes.func.isRequired,
    onChange: PropTypes.func.isRequired,
    onCloudVarOptionChange: PropTypes.func,
    onFocus: PropTypes.func.isRequired,
    onKeyPress: PropTypes.func.isRequired,
    onOk: PropTypes.func.isRequired,
    onScopeOptionSelection: PropTypes.func.isRequired,
    showCloudOption: PropTypes.bool.isRequired,
    showVariableOptions: PropTypes.bool.isRequired,
    title: PropTypes.string.isRequired
};

export default PromptComponent;
