import classNames from 'classnames';
import {connect} from 'react-redux';
import {compose} from 'redux';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import bindAll from 'lodash.bindall';
import bowser from 'bowser';
import React from 'react';

import VM from 'scratch-vm';

import Box from '../box/box.jsx';
import Button from '../button/button.jsx';
import CommunityButton from './community-button.jsx';
import ShareButton from './share-button.jsx';
import {ComingSoonTooltip} from '../coming-soon/coming-soon.jsx';
import Divider from '../divider/divider.jsx';
import ProjectWatcher from '../../containers/project-watcher.jsx';
import MenuBarMenu, {MenuLabel} from './menu-bar-menu.jsx';
import {MenuItem, MenuSection} from '../menu/menu.jsx';
import ProjectTitleInput from './project-title-input.jsx';
import AuthorInfo from './author-info.jsx';
import SB3Downloader from '../../containers/sb3-downloader.jsx';
import DeletionRestorer from '../../containers/deletion-restorer.jsx';
import TurboMode from '../../containers/turbo-mode.jsx';
import MenuBarHOC from '../../containers/menu-bar-hoc.jsx';
import SettingsMenu from './settings-menu.jsx';

import FramerateChanger from '../../containers/tw-framerate-changer.jsx';
import ChangeUsername from '../../containers/tw-change-username.jsx';
import CloudVariablesToggler from '../../containers/tw-cloud-toggler.jsx';
import TWSaveStatus from './tw-save-status.jsx';
import TWNews from './tw-news.jsx';

import {openTipsLibrary, openSettingsModal, openRestorePointModal} from '../../reducers/modals';
import {setPlayer} from '../../reducers/mode';
import {
    isTimeTravel220022BC,
    isTimeTravel1920,
    isTimeTravel1990,
    isTimeTravel2020,
    isTimeTravelNow,
    setTimeTravel
} from '../../reducers/time-travel';
import {
    autoUpdateProject,
    getIsUpdating,
    getIsShowingProject,
    manualUpdateProject,
    requestNewProject,
    remixProject,
    saveProjectAsCopy
} from '../../reducers/project-state';
import {
    openAboutMenu,
    closeAboutMenu,
    aboutMenuOpen,
    openFileMenu,
    closeFileMenu,
    fileMenuOpen,
    openEditMenu,
    closeEditMenu,
    editMenuOpen,
    openModeMenu,
    closeModeMenu,
    modeMenuOpen,
    settingsMenuOpen,
    openSettingsMenu,
    closeSettingsMenu,
    errorsMenuOpen,
    openErrorsMenu,
    closeErrorsMenu
} from '../../reducers/menus';
import {setFileHandle} from '../../reducers/tw.js';

import collectMetadata from '../../lib/collect-metadata';

import styles from './menu-bar.css';

import remixIcon from './icon--remix.svg';
import dropdownCaret from './dropdown-caret.svg';
import aboutIcon from './icon--about.svg';
import fileIcon from './icon--file.svg';
import editIcon from './icon--edit.svg';
import addonsIcon from './addons.svg';
import errorIcon from './tw-error.svg';
import advancedIcon from './tw-advanced.svg';
import settingsIcon from './icon--settings.svg';

import ninetiesLogo from './nineties_logo.svg';
import catLogo from './cat_logo.svg';
import prehistoricLogo from './prehistoric-logo.svg';
import oldtimeyLogo from './oldtimey-logo.svg';

import sharedMessages from '../../lib/shared-messages';

import SeeInsideButton from './tw-see-inside.jsx';
import {notScratchDesktop} from '../../lib/isScratchDesktop.js';
import {APP_NAME} from '../../lib/brand.js';
// eslint-disable-next-line import/no-unresolved
import packageInfo from '../../../package.json';

const twMessages = defineMessages({
    compileError: {
        id: 'tw.menuBar.compileError',
        defaultMessage: '{sprite}: {error}',
        description: 'Error message in error menu'
    },
    about: {
        id: 'tw.menuBar.about',
        defaultMessage: 'About',
        description: 'Accessible label for the about button in the menu bar'
    },
    help: {
        id: 'tw.menuBar.help',
        defaultMessage: 'Help',
        description: 'Accessible label for the help (about menu) button in the menu bar'
    },
    compilerWarnings: {
        id: 'tw.menuBar.compilerWarnings',
        defaultMessage: 'Compiler warnings',
        description: 'Accessible label for the compiler warnings button in the menu bar'
    },
    saved: {
        id: 'tw.projectStatus.saved',
        defaultMessage: 'Saved',
        description: 'Project saved status label'
    },
    unsaved: {
        id: 'tw.projectStatus.unsaved',
        defaultMessage: 'Unsaved changes',
        description: 'Project dirty status label'
    },
    saving: {
        id: 'tw.projectStatus.saving',
        defaultMessage: 'Saving…',
        description: 'Project updating status label'
    },
    version: {
        id: 'tw.projectStatus.version',
        defaultMessage: 'Version {version}',
        description: 'Application version label in the sidebar footer'
    }
});

const MenuBarItemTooltip = ({
    children,
    className,
    enable,
    place = 'bottom'
}) => {
    if (enable) {
        return (
            <React.Fragment>
                {children}
            </React.Fragment>
        );
    }
    return (
        <ComingSoonTooltip
            className={classNames(styles.comingSoon, className)}
            place={place}
            tooltipClassName={styles.comingSoonTooltip}
        >
            {children}
        </ComingSoonTooltip>
    );
};


MenuBarItemTooltip.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    enable: PropTypes.bool,
    place: PropTypes.oneOf(['top', 'bottom', 'left', 'right'])
};

const AboutButton = props => (
    <Button
        className={classNames(styles.menuBarItem, styles.hoverable)}
        iconClassName={styles.aboutIcon}
        iconSrc={aboutIcon}
        aria-label={props.ariaLabel}
        onClick={props.onClick}
    />
);

AboutButton.propTypes = {
    ariaLabel: PropTypes.string,
    onClick: PropTypes.func.isRequired
};

// External links retain normal browser new-tab and modifier-key behavior.
const MenuItemLink = props => (
    <a
        href={props.href}
        rel="noreferrer"
        target="_blank"
        className={styles.menuItemLink}
        onClick={props.onClick}
    >
        <MenuItem>{props.children}</MenuItem>
    </a>
);

MenuItemLink.propTypes = {
    children: PropTypes.node.isRequired,
    href: PropTypes.string.isRequired,
    onClick: PropTypes.func
};


class MenuBar extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleClickSeeInside',
            'handleClickNew',
            'handleClickNewWindow',
            'handleClickRemix',
            'handleClickSave',
            'handleClickSaveAsCopy',
            'handleClickPackager',
            'handleClickDesktopSettings',
            'handleClickRestorePoints',
            'handleClickSeeCommunity',
            'handleClickShare',
            'handleSetMode',
            'handleKeyPress',
            'handleRestoreOption',
            'getSaveToComputerHandler',
            'restoreOptionMessage',
            'handleErrorsLinkClick'
        ]);
    }
    componentDidMount () {
        document.addEventListener('keydown', this.handleKeyPress);
    }
    componentWillUnmount () {
        document.removeEventListener('keydown', this.handleKeyPress);
    }
    async handleClickNew () {
        // if the project is dirty, and user owns the project, we will autosave.
        // but if they are not logged in and can't save, user should consider
        // downloading or logging in first.
        // Note that if user is logged in and editing someone else's project,
        // they'll lose their work.
        const readyToReplaceProject = await this.props.confirmReadyToReplaceProject(
            this.props.intl.formatMessage(sharedMessages.replaceProjectWarning)
        );
        if (readyToReplaceProject) {
            this.props.onClickNew(this.props.canSave && this.props.canCreateNew);
        }
        this.props.onRequestCloseFile();
    }
    handleClickNewWindow () {
        this.props.onClickNewWindow();
        this.props.onRequestCloseFile();
    }
    handleClickRemix () {
        this.props.onClickRemix();
        this.props.onRequestCloseFile();
    }
    handleClickSave () {
        this.props.onClickSave();
        this.props.onRequestCloseFile();
    }
    handleClickSaveAsCopy () {
        this.props.onClickSaveAsCopy();
        this.props.onRequestCloseFile();
    }
    handleClickPackager () {
        this.props.onClickPackager();
        this.props.onRequestCloseFile();
    }
    handleClickDesktopSettings () {
        this.props.onClickDesktopSettings();
        this.props.onRequestCloseSettings();
    }
    handleClickRestorePoints () {
        this.props.onClickRestorePoints();
        this.props.onRequestCloseFile();
    }
    handleClickSeeCommunity (waitForUpdate) {
        if (this.props.shouldSaveBeforeTransition()) {
            this.props.autoUpdateProject(); // save before transitioning to project page
            waitForUpdate(true); // queue the transition to project page
        } else {
            waitForUpdate(false); // immediately transition to project page
        }
    }
    handleClickShare (waitForUpdate) {
        if (!this.props.isShared) {
            if (this.props.canShare) { // save before transitioning to project page
                this.props.onShare();
            }
            if (this.props.canSave) { // save before transitioning to project page
                this.props.autoUpdateProject();
                waitForUpdate(true); // queue the transition to project page
            } else {
                waitForUpdate(false); // immediately transition to project page
            }
        }
    }
    // Modes not offered in this menu must leave both rows unselected.
    getActiveMode () {
        if (this.props.modeNow) return 'NOW';
        if (this.props.mode2020) return '2020';
        return '';
    }
    handleSetMode (mode) {
        return () => {
            // Turn on/off filters for modes.
            if (mode === '1920') {
                document.documentElement.style.filter = 'brightness(.9)contrast(.8)sepia(1.0)';
                document.documentElement.style.height = '100%';
            } else if (mode === '1990') {
                document.documentElement.style.filter = 'hue-rotate(40deg)';
                document.documentElement.style.height = '100%';
            } else {
                document.documentElement.style.filter = '';
                document.documentElement.style.height = '';
            }

            // Change logo for modes
            if (mode === '1990') {
                document.getElementById('logo_img').src = ninetiesLogo;
            } else if (mode === '2020') {
                document.getElementById('logo_img').src = catLogo;
            } else if (mode === '1920') {
                document.getElementById('logo_img').src = oldtimeyLogo;
            } else if (mode === '220022BC') {
                document.getElementById('logo_img').src = prehistoricLogo;
            } else {
                document.getElementById('logo_img').src = this.props.logo;
            }

            this.props.onSetTimeTravelMode(mode);
        };
    }
    handleRestoreOption (restoreFun) {
        return () => {
            restoreFun();
            this.props.onRequestCloseEdit();
        };
    }
    handleErrorsLinkClick () {
        this.props.onRequestCloseErrors();
    }
    handleKeyPress (event) {
        const modifier = bowser.mac ? event.metaKey : event.ctrlKey;
        if (modifier) {
            if (event.key.toLowerCase() === 's') {
                this.props.handleSaveProject();
                event.preventDefault();
            } else if (event.key.toLowerCase() === 'o') {
                event.preventDefault();
                this.props.onStartSelectingFileUpload();
            }
        }
    }
    getSaveToComputerHandler (downloadProjectCallback) {
        return () => {
            this.props.onRequestCloseFile();
            downloadProjectCallback();
            if (this.props.onProjectTelemetryEvent) {
                const metadata = collectMetadata(this.props.vm, this.props.projectTitle, this.props.locale);
                this.props.onProjectTelemetryEvent('projectDidSave', metadata);
            }
        };
    }
    restoreOptionMessage (deletedItem) {
        switch (deletedItem) {
        case 'Sprite':
            return (<FormattedMessage
                defaultMessage="Restore Sprite"
                description="Menu bar item for restoring the last deleted sprite."
                id="gui.menuBar.restoreSprite"
            />);
        case 'Sound':
            return (<FormattedMessage
                defaultMessage="Restore Sound"
                description="Menu bar item for restoring the last deleted sound."
                id="gui.menuBar.restoreSound"
            />);
        case 'Costume':
            return (<FormattedMessage
                defaultMessage="Restore Costume"
                description="Menu bar item for restoring the last deleted costume."
                id="gui.menuBar.restoreCostume"
            />);
        default: {
            return (<FormattedMessage
                defaultMessage="Restore"
                description="Menu bar item for restoring the last deleted item in its disabled state." /* eslint-disable-line max-len */
                id="gui.menuBar.restore"
            />);
        }
        }
    }
    handleClickSeeInside () {
        this.props.onClickSeeInside();
    }
    buildAboutMenu (onClickAbout) {
        if (!onClickAbout) {
            // hide the button
            return null;
        }
        if (typeof onClickAbout === 'function') {
            // make a button which calls a function
            return (
                <AboutButton
                    onClick={onClickAbout}
                    ariaLabel={this.props.intl.formatMessage(twMessages.about)}
                />
            );
        }
        // assume it's an array of objects
        // each item must have a 'title' FormattedMessage and a 'handleClick' function
        // generate a menu with items for each object in the array
        return (
            <MenuLabel
                open={this.props.aboutMenuOpen}
                onClose={this.props.onRequestCloseAbout}
                onOpen={this.props.onRequestOpenAbout}
            >
                <img
                    aria-label={this.props.intl.formatMessage(twMessages.help)}
                    className={styles.aboutIcon}
                    src={aboutIcon}
                    draggable={false}
                />
                <MenuBarMenu
                    className={classNames(styles.menuBarMenu)}
                    open={this.props.aboutMenuOpen}
                    place={this.props.isRtl ? 'left' : 'right'}
                >
                    {
                        onClickAbout.map(itemProps => (
                            <MenuItem
                                key={itemProps.title}
                                onClick={this.wrapAboutMenuCallback(itemProps.onClick)}
                            >
                                {itemProps.title}
                            </MenuItem>
                        ))
                    }
                </MenuBarMenu>
            </MenuLabel>
        );
    }
    wrapAboutMenuCallback (callback) {
        return () => {
            callback();
            this.props.onRequestCloseAbout();
        };
    }

    render () {
        const saveNowMessage = (
            <FormattedMessage
                defaultMessage="Save now"
                description="Menu bar item for saving now"
                id="gui.menuBar.saveNow"
            />
        );
        const createCopyMessage = (
            <FormattedMessage
                defaultMessage="Save as a copy"
                description="Menu bar item for saving as a copy"
                id="gui.menuBar.saveAsCopy"
            />
        );
        const remixMessage = (
            <FormattedMessage
                defaultMessage="Remix"
                description="Menu bar item for remixing"
                id="gui.menuBar.remix"
            />
        );
        const newProjectMessage = (
            <FormattedMessage
                defaultMessage="New"
                description="Menu bar item for creating a new project"
                id="gui.menuBar.new"
            />
        );
        const remixButton = (
            <Button
                className={classNames(
                    styles.menuBarButton,
                    styles.remixButton
                )}
                iconClassName={styles.remixButtonIcon}
                iconSrc={remixIcon}
                onClick={this.handleClickRemix}
            >
                {remixMessage}
            </Button>
        );
        // Show the About button only if we have a handler for it (like in the desktop app)
        const aboutButton = this.buildAboutMenu(this.props.onClickAbout);
        const menuBar = (
            <Box
                className={classNames(
                    this.props.className,
                    styles.menuBar,
                    {[styles.sidebarMode]: Boolean(this.props.onOpenSettingsPage)}
                )}
            >
                <div
                    className={styles.menuBarInner}
                >
                    {this.props.onOpenSettingsPage ? (
                        <div className={styles.brandRow}>
                            {this.props.logo ? (
                                <img
                                    className={styles.brandLogo}
                                    src={this.props.logo}
                                    alt=""
                                    draggable={false}
                                />
                            ) : null}
                            <span>{APP_NAME}</span>
                        </div>
                    ) : null}
                    <div className={styles.mainMenu}>
                        <div className={styles.fileGroup}>
                            {this.props.errors.length > 0 && <div>
                                <MenuLabel
                                    open={this.props.errorsMenuOpen}
                                    onClose={this.props.onRequestCloseErrors}
                                    onOpen={this.props.onClickErrors}
                                >
                                    <img
                                        aria-label={this.props.intl.formatMessage(twMessages.compilerWarnings)}
                                        src={errorIcon}
                                        draggable={false}
                                        width={20}
                                        height={20}
                                    />
                                    <img
                                        src={dropdownCaret}
                                        draggable={false}
                                        width={8}
                                        height={5}
                                    />
                                    <MenuBarMenu
                                        className={classNames(styles.menuBarMenu)}
                                        open={this.props.errorsMenuOpen}
                                        place={this.props.isRtl ? 'left' : 'right'}
                                    >
                                        <MenuSection>
                                            <MenuItemLink
                                                href="https://scratch.mit.edu/users/GarboMuffin/#comments"
                                                onClick={this.handleErrorsLinkClick}
                                            >
                                                <FormattedMessage
                                                    defaultMessage="Some scripts encountered errors."
                                                    description="Link in error menu"
                                                    id="tw.menuBar.reportError1"
                                                />
                                            </MenuItemLink>
                                            <MenuItemLink
                                                href="https://scratch.mit.edu/users/GarboMuffin/#comments"
                                                onClick={this.handleErrorsLinkClick}
                                            >
                                                <FormattedMessage
                                                    defaultMessage="This is a bug. Please report it."
                                                    description="Link in error menu"
                                                    id="tw.menuBar.reportError2"
                                                />
                                            </MenuItemLink>
                                        </MenuSection>
                                        <MenuSection>
                                            {this.props.errors.map(({id, sprite, error}) => (
                                                <MenuItem key={id}>
                                                    {this.props.intl.formatMessage(twMessages.compileError, {
                                                        sprite,
                                                        error
                                                    })}
                                                </MenuItem>
                                            ))}
                                        </MenuSection>
                                    </MenuBarMenu>
                                </MenuLabel>
                            </div>}

                            {this.props.onOpenSettingsPage ? (
                                <button
                                    type="button"
                                    className={classNames(styles.menuBarItem, styles.hoverable, styles.navButton, {
                                        [styles.active]: this.props.activePage === 'settings'
                                    })}
                                    // eslint-disable-next-line react/jsx-no-bind
                                    onClick={() => this.props.onOpenSettingsPage('language')}
                                >
                                    <img
                                        src={settingsIcon}
                                        alt=""
                                        draggable={false}
                                        width={20}
                                        height={20}
                                    />
                                    <span className={styles.collapsibleLabel}>
                                        {this.props.intl.formatMessage({
                                            id: 'gui.menuBar.settings',
                                            defaultMessage: 'Settings',
                                            description: 'Settings menu'
                                        })}
                                    </span>
                                </button>
                            ) : (this.props.canChangeTheme || this.props.canChangeLanguage) && (<SettingsMenu
                                canChangeLanguage={this.props.canChangeLanguage}
                                canChangeTheme={this.props.canChangeTheme}
                                isRtl={this.props.isRtl}
                                onClickDesktopSettings={
                                    this.props.onClickDesktopSettings &&
                                    this.handleClickDesktopSettings
                                }
                                // eslint-disable-next-line react/jsx-no-bind
                                onOpenCustomSettings={
                                    this.props.onClickAddonSettings &&
                                    this.props.onClickAddonSettings.bind(null, 'editor-theme3')
                                }
                                onRequestClose={this.props.onRequestCloseSettings}
                                onRequestOpen={this.props.onClickSettings}
                                settingsMenuOpen={this.props.settingsMenuOpen}
                            />)}
                            {(this.props.canManageFiles) && (
                                <div
                                    className={classNames(styles.navAccordion, {
                                        [styles.navAccordionSidebar]: Boolean(this.props.onOpenSettingsPage)
                                    })}
                                >
                                    <MenuLabel
                                        open={this.props.fileMenuOpen}
                                        onClose={this.props.onRequestCloseFile}
                                        onOpen={this.props.onClickFile}
                                    >
                                        <img
                                            src={fileIcon}
                                            draggable={false}
                                            width={20}
                                            height={20}
                                        />
                                        <span className={styles.collapsibleLabel}>
                                            <FormattedMessage
                                                defaultMessage="File"
                                                description="Text for file dropdown menu"
                                                id="gui.menuBar.file"
                                            />
                                        </span>
                                        <img
                                            src={dropdownCaret}
                                            draggable={false}
                                            width={8}
                                            height={5}
                                        />
                                        <MenuBarMenu
                                            className={classNames(styles.menuBarMenu)}
                                            open={this.props.fileMenuOpen}
                                            place={this.props.isRtl ? 'left' : 'right'}
                                        >
                                            <MenuItem
                                                onClick={this.handleClickNew}
                                            >
                                                {newProjectMessage}
                                            </MenuItem>
                                            {this.props.onClickNewWindow && (
                                                <MenuItem
                                                    onClick={this.handleClickNewWindow}
                                                >
                                                    <FormattedMessage
                                                        defaultMessage="New window"
                                                        // eslint-disable-next-line max-len
                                                        description="Part of desktop app. Menu bar item that creates a new window."
                                                        id="tw.menuBar.newWindow"
                                                    />
                                                </MenuItem>
                                            )}
                                            {(this.props.canSave ||
                                                this.props.canCreateCopy ||
                                                this.props.canRemix) && (
                                                <MenuSection>
                                                    {this.props.canSave && (
                                                        <MenuItem onClick={this.handleClickSave}>
                                                            {saveNowMessage}
                                                        </MenuItem>
                                                    )}
                                                    {this.props.canCreateCopy && (
                                                        <MenuItem onClick={this.handleClickSaveAsCopy}>
                                                            {createCopyMessage}
                                                        </MenuItem>
                                                    )}
                                                    {this.props.canRemix && (
                                                        <MenuItem onClick={this.handleClickRemix}>
                                                            {remixMessage}
                                                        </MenuItem>
                                                    )}
                                                </MenuSection>
                                            )}
                                            <MenuSection>
                                                <MenuItem
                                                    onClick={this.props.onStartSelectingFileUpload}
                                                >
                                                    {this.props.intl.formatMessage(
                                                        sharedMessages.loadFromComputerTitle
                                                    )}
                                                </MenuItem>
                                                <SB3Downloader
                                                    showSaveFilePicker={this.props.showSaveFilePicker}
                                                >
                                                    {(_className, downloadProject, extended) => (
                                                        <React.Fragment>
                                                            {extended.available && (
                                                                <React.Fragment>
                                                                    {extended.name !== null && (
                                                                    // eslint-disable-next-line max-len
                                                                        <MenuItem onClick={this.getSaveToComputerHandler(extended.saveToLastFile)}>
                                                                            <FormattedMessage
                                                                                defaultMessage="Save to {file}"
                                                                                // eslint-disable-next-line max-len
                                                                                description="Menu bar item to save project to an existing file on the user's computer"
                                                                                id="tw.saveTo"
                                                                                values={{
                                                                                    file: extended.name
                                                                                }}
                                                                            />
                                                                        </MenuItem>
                                                                    )}
                                                                    {/* eslint-disable-next-line max-len */}
                                                                    <MenuItem onClick={this.getSaveToComputerHandler(extended.saveAsNew)}>
                                                                        <FormattedMessage
                                                                            defaultMessage="Save as..."
                                                                            // eslint-disable-next-line max-len
                                                                            description="Menu bar item to select a new file to save the project as"
                                                                            id="tw.saveAs"
                                                                        />
                                                                    </MenuItem>
                                                                </React.Fragment>
                                                            )}
                                                            {notScratchDesktop() && (
                                                                <MenuItem
                                                                    onClick={
                                                                        this.getSaveToComputerHandler(downloadProject)
                                                                    }
                                                                >
                                                                    {extended.available ? (
                                                                        <FormattedMessage
                                                                            defaultMessage="Save to separate file..."
                                                                            // eslint-disable-next-line max-len
                                                                            description="Download the project once, without being able to easily save to the same spot"
                                                                            id="tw.oldDownload"
                                                                        />
                                                                    ) : (
                                                                        this.props.intl.formatMessage({
                                                                            id: 'gui.menuBar.downloadToComputer',
                                                                            defaultMessage: 'Save to your computer',
                                                                            // eslint-disable-next-line max-len
                                                                            description: 'Menu bar item for downloading a project to your computer'
                                                                        })
                                                                    )}
                                                                </MenuItem>
                                                            )}
                                                        </React.Fragment>
                                                    )}
                                                </SB3Downloader>
                                            </MenuSection>
                                            {this.props.onClickPackager && (
                                                <MenuSection>
                                                    <MenuItem
                                                        onClick={this.handleClickPackager}
                                                    >
                                                        <FormattedMessage
                                                            defaultMessage="Package project"
                                                            // eslint-disable-next-line max-len
                                                            description="Menu bar item to open the current project in the packager"
                                                            id="tw.menuBar.package"
                                                        />
                                                    </MenuItem>
                                                </MenuSection>
                                            )}
                                            <MenuSection>
                                                <MenuItem onClick={this.handleClickRestorePoints}>
                                                    <FormattedMessage
                                                        defaultMessage="Restore points"
                                                        description="Menu bar item to manage restore points"
                                                        id="tw.menuBar.restorePoints"
                                                    />
                                                </MenuItem>
                                            </MenuSection>
                                        </MenuBarMenu>
                                    </MenuLabel>
                                </div>
                            )}

                            <div
                                className={classNames(styles.navAccordion, {
                                    [styles.navAccordionSidebar]: Boolean(this.props.onOpenSettingsPage)
                                })}
                            >
                                <MenuLabel
                                    open={this.props.editMenuOpen}
                                    onClose={this.props.onRequestCloseEdit}
                                    onOpen={this.props.onClickEdit}
                                >
                                    <img
                                        src={editIcon}
                                        draggable={false}
                                        width={20}
                                        height={20}
                                    />
                                    <span className={styles.collapsibleLabel}>
                                        <FormattedMessage
                                            defaultMessage="Edit"
                                            description="Text for edit dropdown menu"
                                            id="gui.menuBar.edit"
                                        />
                                    </span>
                                    <img
                                        src={dropdownCaret}
                                        draggable={false}
                                        width={8}
                                        height={5}
                                    />
                                    <MenuBarMenu
                                        className={classNames(styles.menuBarMenu)}
                                        open={this.props.editMenuOpen}
                                        place={this.props.isRtl ? 'left' : 'right'}
                                    >
                                        {this.props.isPlayerOnly ? null : (
                                            <DeletionRestorer>{(handleRestore, {restorable, deletedItem}) => (
                                                <MenuItem
                                                    disabled={!restorable}
                                                    onClick={this.handleRestoreOption(handleRestore)}
                                                >
                                                    {this.restoreOptionMessage(deletedItem)}
                                                </MenuItem>
                                            )}</DeletionRestorer>
                                        )}
                                        <MenuSection>
                                            <TurboMode>{(toggleTurboMode, {turboMode}) => (
                                                <MenuItem onClick={toggleTurboMode}>
                                                    {turboMode ? (
                                                        <FormattedMessage
                                                            defaultMessage="Turn off Turbo Mode"
                                                            description="Menu bar item for turning off turbo mode"
                                                            id="gui.menuBar.turboModeOff"
                                                        />
                                                    ) : (
                                                        <FormattedMessage
                                                            defaultMessage="Turn on Turbo Mode"
                                                            description="Menu bar item for turning on turbo mode"
                                                            id="gui.menuBar.turboModeOn"
                                                        />
                                                    )}
                                                </MenuItem>
                                            )}</TurboMode>
                                            <FramerateChanger>{(changeFramerate, {framerate}) => (
                                                <MenuItem onClick={changeFramerate}>
                                                    {framerate === 60 ? (
                                                        <FormattedMessage
                                                            defaultMessage="Turn off 60 FPS Mode"
                                                            description="Menu bar item for turning off 60 FPS mode"
                                                            id="tw.menuBar.60off"
                                                        />
                                                    ) : (
                                                        <FormattedMessage
                                                            defaultMessage="Turn on 60 FPS Mode"
                                                            description="Menu bar item for turning on 60 FPS mode"
                                                            id="tw.menuBar.60on"
                                                        />
                                                    )}
                                                </MenuItem>
                                            )}</FramerateChanger>
                                            <ChangeUsername>{changeUsername => (
                                                <MenuItem onClick={changeUsername}>
                                                    <FormattedMessage
                                                        defaultMessage="Change Username"
                                                        description="Menu bar item for changing the username"
                                                        id="tw.menuBar.changeUsername"
                                                    />
                                                </MenuItem>
                                            )}</ChangeUsername>
                                            {/* eslint-disable-next-line max-len */}
                                            <CloudVariablesToggler>{(toggleCloudVariables, {enabled, canUseCloudVariables}) => (
                                                <MenuItem
                                                    disabled={!canUseCloudVariables}
                                                    onClick={toggleCloudVariables}
                                                >
                                                    {canUseCloudVariables ? (
                                                        enabled ? (
                                                            <FormattedMessage
                                                                // eslint-disable-next-line max-len
                                                                defaultMessage="Disable Cloud Variables"
                                                                // eslint-disable-next-line max-len
                                                                description="Menu bar item for disabling cloud variables"
                                                                id="tw.menuBar.cloudOff"
                                                            />
                                                        ) : (
                                                            <FormattedMessage
                                                                defaultMessage="Enable Cloud Variables"
                                                                description="Menu bar item for enabling cloud variables"
                                                                id="tw.menuBar.cloudOn"
                                                            />
                                                        )
                                                    ) : (
                                                        <FormattedMessage
                                                            // eslint-disable-next-line max-len
                                                            defaultMessage="Cloud Variables are not Available"
                                                            // eslint-disable-next-line max-len
                                                            description="Menu bar item for when cloud variables are not available"
                                                            id="tw.menuBar.cloudUnavailable"
                                                        />
                                                    )}
                                                </MenuItem>
                                            )}</CloudVariablesToggler>
                                        </MenuSection>
                                        <MenuSection>
                                            <MenuItem
                                                onClick={
                                                    this.props.onOpenAdvancedSettings || this.props.onClickSettingsModal
                                                }
                                            >
                                                <FormattedMessage
                                                    defaultMessage="Advanced Settings"
                                                    description="Menu bar item for advanced settings"
                                                    id="tw.menuBar.moreSettings"
                                                />
                                            </MenuItem>
                                        </MenuSection>
                                    </MenuBarMenu>
                                </MenuLabel>
                            </div>

                            {this.props.isTotallyNormal && (
                                <MenuLabel
                                    open={this.props.modeMenuOpen}
                                    onClose={this.props.onRequestCloseMode}
                                    onOpen={this.props.onClickMode}
                                >
                                    <FormattedMessage
                                        defaultMessage="Mode"
                                        description="Mode menu item in the menu bar"
                                        id="gui.menuBar.modeMenu"
                                    />
                                    <img
                                        src={dropdownCaret}
                                        draggable={false}
                                        width={8}
                                        height={5}
                                    />
                                    <MenuBarMenu
                                        className={classNames(styles.menuBarMenu)}
                                        open={this.props.modeMenuOpen}
                                        place={this.props.isRtl ? 'left' : 'right'}
                                    >
                                        <MenuSection>
                                            <MenuItem onClick={this.handleSetMode('NOW')}>
                                                <span
                                                    className={classNames({
                                                        [styles.inactive]: this.getActiveMode() !== 'NOW'
                                                    })}
                                                >
                                                    {'✓'}
                                                </span>
                                                {' '}
                                                <FormattedMessage
                                                    defaultMessage="Normal mode"
                                                    description="April fools: resets editor to not have any pranks"
                                                    id="gui.menuBar.normalMode"
                                                />
                                            </MenuItem>
                                            <MenuItem onClick={this.handleSetMode('2020')}>
                                                <span
                                                    className={classNames({
                                                        [styles.inactive]: this.getActiveMode() !== '2020'
                                                    })}
                                                >
                                                    {'✓'}
                                                </span>
                                                {' '}
                                                <FormattedMessage
                                                    defaultMessage="Caturday mode"
                                                    description="April fools: Cat blocks mode"
                                                    id="gui.menuBar.caturdayMode"
                                                />
                                            </MenuItem>
                                        </MenuSection>
                                    </MenuBarMenu>
                                </MenuLabel>
                            )}

                            {this.props.onClickAddonSettings && (
                                <button
                                    type="button"
                                    className={classNames(styles.menuBarItem, styles.hoverable, styles.navButton, {
                                        [styles.active]: this.props.activePage === 'addons'
                                    })}
                                    onClick={this.props.onClickAddonSettings}
                                >
                                    <img
                                        src={addonsIcon}
                                        draggable={false}
                                        width={20}
                                        height={20}
                                    />
                                    <span className={styles.collapsibleLabel}>
                                        <FormattedMessage
                                            defaultMessage="Addons"
                                            description="Button to open addon settings"
                                            id="tw.menuBar.addons"
                                        />
                                    </span>
                                </button>
                            )}
                            {(this.props.onClickSettingsModal || this.props.onOpenAdvancedSettings) && (
                                <button
                                    type="button"
                                    className={classNames(styles.menuBarItem, styles.hoverable, styles.navButton, {
                                        [styles.active]: this.props.activePage === 'settings' &&
                                            this.props.settingsSection === 'advanced'
                                    })}
                                    onClick={this.props.onOpenAdvancedSettings || this.props.onClickSettingsModal}
                                >
                                    <img
                                        src={advancedIcon}
                                        draggable={false}
                                        width={20}
                                        height={20}
                                    />
                                    <span className={styles.collapsibleLabel}>
                                        <FormattedMessage
                                            defaultMessage="Advanced"
                                            description="Button to open advanced settings menu"
                                            id="tw.menuBar.advanced"
                                        />
                                    </span>
                                </button>
                            )}
                        </div>

                        <Divider className={styles.divider} />

                        <div className={styles.projectBlock}>
                            {this.props.canEditTitle ? (
                                <div className={classNames(styles.menuBarItem, styles.growable)}>
                                    <MenuBarItemTooltip
                                        enable
                                        id="title-field"
                                    >
                                        <ProjectTitleInput
                                            className={classNames(styles.titleFieldGrowable)}
                                        />
                                    </MenuBarItemTooltip>
                                </div>
                            ) : ((this.props.authorUsername && this.props.authorUsername !== this.props.username) ? (
                                <AuthorInfo
                                    className={styles.authorInfo}
                                    imageUrl={this.props.authorThumbnailUrl}
                                    projectId={this.props.projectId}
                                    projectTitle={this.props.projectTitle}
                                    userId={this.props.authorId}
                                    username={this.props.authorUsername}
                                />
                            ) : null)}
                            {this.props.onOpenSettingsPage ? (
                                <div className={styles.projectStatus}>
                                    <span
                                        className={classNames(styles.statusDot, {
                                            [styles.statusDirty]: this.props.projectChanged,
                                            [styles.statusSaving]: this.props.isUpdating
                                        })}
                                    />
                                    <span>
                                        {this.props.isUpdating ? (
                                            <FormattedMessage {...twMessages.saving} />
                                        ) : this.props.projectChanged ? (
                                            <FormattedMessage {...twMessages.unsaved} />
                                        ) : (
                                            <FormattedMessage {...twMessages.saved} />
                                        )}
                                    </span>
                                </div>
                            ) : null}
                            {this.props.canShare ? (
                                (this.props.isShowingProject || this.props.isUpdating) && (
                                    <div className={classNames(styles.menuBarItem)}>
                                        <ProjectWatcher onDoneUpdating={this.props.onSeeCommunity}>
                                            {
                                                waitForUpdate => (
                                                    <ShareButton
                                                        className={styles.menuBarButton}
                                                        isShared={this.props.isShared}
                                                        /* eslint-disable react/jsx-no-bind */
                                                        onClick={() => {
                                                            this.handleClickShare(waitForUpdate);
                                                        }}
                                                    /* eslint-enable react/jsx-no-bind */
                                                    />
                                                )
                                            }
                                        </ProjectWatcher>
                                    </div>
                                )
                            ) : this.props.showComingSoon ? (
                                <div className={classNames(styles.menuBarItem)}>
                                    <MenuBarItemTooltip id="share-button">
                                        <ShareButton className={styles.menuBarButton} />
                                    </MenuBarItemTooltip>
                                </div>
                            ) : null}
                            {this.props.canRemix && (
                                <div className={classNames(styles.menuBarItem)}>
                                    {remixButton}
                                </div>
                            )}
                            <div className={classNames(styles.menuBarItem, styles.communityButtonWrapper)}>
                                {this.props.enableCommunity ? (
                                    (this.props.isShowingProject || this.props.isUpdating) && (
                                        <ProjectWatcher onDoneUpdating={this.props.onSeeCommunity}>
                                            {
                                                waitForUpdate => (
                                                    <CommunityButton
                                                        className={styles.menuBarButton}
                                                        /* eslint-disable react/jsx-no-bind */
                                                        onClick={() => {
                                                            this.handleClickSeeCommunity(waitForUpdate);
                                                        }}
                                                    /* eslint-enable react/jsx-no-bind */
                                                    />
                                                )
                                            }
                                        </ProjectWatcher>
                                    )
                                ) : (this.props.showComingSoon ? (
                                    <MenuBarItemTooltip id="community-button">
                                        <CommunityButton className={styles.menuBarButton} />
                                    </MenuBarItemTooltip>
                                ) : (this.props.enableSeeInside ? (
                                    <SeeInsideButton
                                        className={styles.menuBarButton}
                                        onClick={this.handleClickSeeInside}
                                    />
                                ) : []))}
                            </div>
                        </div>

                    </div>

                    <div className={styles.accountInfoGroup}>
                        <TWSaveStatus
                            showSaveFilePicker={this.props.showSaveFilePicker}
                        />
                    </div>

                    {this.props.children ? (
                        <div className={styles.backpackDock}>
                            {this.props.children}
                        </div>
                    ) : null}

                    {this.props.onOpenSettingsPage ? (
                        <div className={styles.sidebarFooter}>
                            <button
                                type="button"
                                className={styles.footerButton}
                                onClick={this.props.onOpenTipLibrary}
                            >
                                <FormattedMessage {...twMessages.help} />
                            </button>
                            <button
                                type="button"
                                className={styles.footerButton}
                                onClick={this.props.onClickFeedback}
                            >
                                <FormattedMessage
                                    defaultMessage="Feedback"
                                    description="Button to give feedback in the menu bar"
                                    id="tw.feedbackButton"
                                    values={{APP_NAME}}
                                />
                            </button>
                            <span className={styles.version}>
                                <FormattedMessage
                                    {...twMessages.version}
                                    values={{version: packageInfo.version}}
                                />
                            </span>
                        </div>
                    ) : null}

                    {this.props.onOpenSettingsPage ? null : aboutButton}
                </div>
            </Box>
        );

        return (
            <React.Fragment>
                {menuBar}
                <TWNews />
            </React.Fragment>
        );
    }
}


MenuBar.propTypes = {
    activePage: PropTypes.string,
    settingsSection: PropTypes.string,
    children: PropTypes.node,
    enableSeeInside: PropTypes.bool,
    onClickSeeInside: PropTypes.func,
    aboutMenuOpen: PropTypes.bool,
    authorId: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
    authorThumbnailUrl: PropTypes.string,
    authorUsername: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
    autoUpdateProject: PropTypes.func,
    canChangeLanguage: PropTypes.bool,
    canChangeTheme: PropTypes.bool,
    logo: PropTypes.string,
    canCreateCopy: PropTypes.bool,
    canCreateNew: PropTypes.bool,
    canEditTitle: PropTypes.bool,
    canManageFiles: PropTypes.bool,
    canRemix: PropTypes.bool,
    canSave: PropTypes.bool,
    canShare: PropTypes.bool,
    className: PropTypes.string,
    errors: PropTypes.arrayOf(PropTypes.shape({
        sprite: PropTypes.string,
        error: PropTypes.string,
        id: PropTypes.number
    })),
    errorsMenuOpen: PropTypes.bool,
    onClickErrors: PropTypes.func,
    onRequestCloseErrors: PropTypes.func,
    confirmReadyToReplaceProject: PropTypes.func,
    editMenuOpen: PropTypes.bool,
    enableCommunity: PropTypes.bool,
    fileMenuOpen: PropTypes.bool,
    handleSaveProject: PropTypes.func,
    intl: intlShape,
    isPlayerOnly: PropTypes.bool,
    isRtl: PropTypes.bool,
    isShared: PropTypes.bool,
    isShowingProject: PropTypes.bool,
    isTotallyNormal: PropTypes.bool,
    isUpdating: PropTypes.bool,
    locale: PropTypes.string.isRequired,
    mode2020: PropTypes.bool,
    modeMenuOpen: PropTypes.bool,
    modeNow: PropTypes.bool,
    onClickAbout: PropTypes.oneOfType([
        PropTypes.func, // button mode: call this callback when the About button is clicked
        PropTypes.arrayOf( // menu mode: list of items in the About menu
            PropTypes.shape({
                title: PropTypes.string, // text for the menu item
                onClick: PropTypes.func // call this callback when the menu item is clicked
            })
        )
    ]),
    onClickAddonSettings: PropTypes.func,
    onClickDesktopSettings: PropTypes.func,
    onClickPackager: PropTypes.func,
    onClickRestorePoints: PropTypes.func,
    onClickEdit: PropTypes.func,
    onClickFile: PropTypes.func,
    onClickFeedback: PropTypes.func,

    onClickMode: PropTypes.func,
    onClickNew: PropTypes.func,
    onClickNewWindow: PropTypes.func,
    onClickRemix: PropTypes.func,
    onClickSave: PropTypes.func,
    onClickSaveAsCopy: PropTypes.func,
    onClickSettings: PropTypes.func,
    onClickSettingsModal: PropTypes.func,
    onOpenSettingsPage: PropTypes.func,
    onOpenAdvancedSettings: PropTypes.func,
    onOpenTipLibrary: PropTypes.func,
    onProjectTelemetryEvent: PropTypes.func,
    onRequestCloseAbout: PropTypes.func,
    onRequestCloseEdit: PropTypes.func,
    onRequestCloseFile: PropTypes.func,
    onRequestCloseMode: PropTypes.func,
    onRequestCloseSettings: PropTypes.func,
    onRequestOpenAbout: PropTypes.func,
    onSeeCommunity: PropTypes.func,
    onSetTimeTravelMode: PropTypes.func,
    onShare: PropTypes.func,
    onStartSelectingFileUpload: PropTypes.func,
    projectChanged: PropTypes.bool,
    projectId: PropTypes.string,
    projectTitle: PropTypes.string,
    settingsMenuOpen: PropTypes.bool,
    shouldSaveBeforeTransition: PropTypes.func,
    showSaveFilePicker: PropTypes.func,
    showComingSoon: PropTypes.bool,
    username: PropTypes.string,
    vm: PropTypes.instanceOf(VM).isRequired
};

MenuBar.defaultProps = {
    onShare: () => {}
};

const mapStateToProps = state => {
    const loadingState = state.scratchGui.projectState.loadingState;
    const user = state.session && state.session.session && state.session.session.user;
    return {
        authorUsername: state.scratchGui.tw.author.username,
        authorThumbnailUrl: state.scratchGui.tw.author.thumbnail,
        projectId: state.scratchGui.projectState.projectId,
        aboutMenuOpen: aboutMenuOpen(state),
        fileMenuOpen: fileMenuOpen(state),
        editMenuOpen: editMenuOpen(state),
        errors: state.scratchGui.tw.compileErrors,
        errorsMenuOpen: errorsMenuOpen(state),
        isPlayerOnly: state.scratchGui.mode.isPlayerOnly,
        isRtl: state.locales.isRtl,
        isUpdating: getIsUpdating(loadingState),
        isShowingProject: getIsShowingProject(loadingState),
        locale: state.locales.locale,
        modeMenuOpen: modeMenuOpen(state),
        projectTitle: state.scratchGui.projectTitle,
        settingsMenuOpen: settingsMenuOpen(state),
        username: user ? user.username : null,
        vm: state.scratchGui.vm,
        mode220022BC: isTimeTravel220022BC(state),
        mode1920: isTimeTravel1920(state),
        mode1990: isTimeTravel1990(state),
        mode2020: isTimeTravel2020(state),
        modeNow: isTimeTravelNow(state)
    };
};

const mapDispatchToProps = dispatch => ({
    onClickSeeInside: () => dispatch(setPlayer(false)),
    autoUpdateProject: () => dispatch(autoUpdateProject()),
    onOpenTipLibrary: () => dispatch(openTipsLibrary()),
    onClickFile: () => dispatch(openFileMenu()),
    onRequestCloseFile: () => dispatch(closeFileMenu()),
    onClickEdit: () => dispatch(openEditMenu()),
    onRequestCloseEdit: () => dispatch(closeEditMenu()),
    onClickErrors: () => dispatch(openErrorsMenu()),
    onRequestCloseErrors: () => dispatch(closeErrorsMenu()),
    onClickMode: () => dispatch(openModeMenu()),
    onRequestCloseMode: () => dispatch(closeModeMenu()),
    onRequestOpenAbout: () => dispatch(openAboutMenu()),
    onRequestCloseAbout: () => dispatch(closeAboutMenu()),
    onClickRestorePoints: () => dispatch(openRestorePointModal()),
    onClickFeedback: () => {
        window.open('https://github.com/CxyWindows6/scratch-gui/issues', '_blank', 'noopener');
    },
    onClickSettings: () => dispatch(openSettingsMenu()),
    onClickSettingsModal: () => {
        dispatch(closeEditMenu());
        dispatch(openSettingsModal());
    },
    onRequestCloseSettings: () => dispatch(closeSettingsMenu()),
    onClickNew: needSave => {
        dispatch(requestNewProject(needSave));
        dispatch(setFileHandle(null));
    },
    onClickRemix: () => dispatch(remixProject()),
    onClickSave: () => dispatch(manualUpdateProject()),
    onClickSaveAsCopy: () => dispatch(saveProjectAsCopy()),
    onSeeCommunity: () => dispatch(setPlayer(true)),
    onSetTimeTravelMode: mode => dispatch(setTimeTravel(mode))
});

export default compose(
    injectIntl,
    MenuBarHOC,
    connect(
        mapStateToProps,
        mapDispatchToProps
    )
)(MenuBar);
