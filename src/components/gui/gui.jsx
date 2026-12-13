import classNames from 'classnames';
import omit from 'lodash.omit';
import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import {connect} from 'react-redux';
import {Tab, Tabs, TabList, TabPanel} from 'react-tabs';
import tabStyles from 'react-tabs/style/react-tabs.css';
import VM from 'scratch-vm';

import Blocks from '../../containers/blocks.jsx';
import CostumeTab from '../../containers/costume-tab.jsx';
import TargetPane from '../../containers/target-pane.jsx';
import SoundTab from '../../containers/sound-tab.jsx';
import StageWrapper from '../../containers/stage-wrapper.jsx';
import Box from '../box/box.jsx';
import MenuBar from '../menu-bar/menu-bar.jsx';
import CostumeLibrary from '../../containers/costume-library.jsx';
import BackdropLibrary from '../../containers/backdrop-library.jsx';
import Watermark from '../../containers/watermark.jsx';

import Backpack from '../../containers/backpack.jsx';
import BrowserModal from '../browser-modal/browser-modal.jsx';
import TipsLibrary from '../../containers/tips-library.jsx';
import Cards from '../../containers/cards.jsx';
import Alerts from '../../containers/alerts.jsx';
import SettingsPage from '../../containers/settings-page.jsx';
import AddonSettings from '../../addons/settings/settings.jsx';
import Welcome from '../welcome/welcome.jsx';
import WorkspaceSkeleton from '../workspace-skeleton/workspace-skeleton.jsx';
import DragLayer from '../../containers/drag-layer.jsx';
import ConnectionModal from '../../containers/connection-modal.jsx';
import TelemetryModal from '../telemetry-modal/telemetry-modal.jsx';
import TWUsernameModal from '../../containers/tw-username-modal.jsx';
import TWSettingsModal from '../../containers/tw-settings-modal.jsx';
import TWSecurityManager from '../../containers/tw-security-manager.jsx';
import TWCustomExtensionModal from '../../containers/tw-custom-extension-modal.jsx';
import TWRestorePointManager from '../../containers/tw-restore-point-manager.jsx';
import TWFontsModal from '../../containers/tw-fonts-modal.jsx';
import TWUnknownPlatformModal from '../../containers/tw-unknown-platform-modal.jsx';
import TWInvalidProjectModal from '../../containers/tw-invalid-project-modal.jsx';

import {STAGE_DISPLAY_SIZES} from '../../lib/layout-constants';
import {COSTUMES_TAB_INDEX, SOUNDS_TAB_INDEX} from '../../reducers/editor-tab';
import {WORKSPACE_PAGE} from '../../reducers/workspace-page';
import {GUI_AUTO, GUI_LUMEN, GUI_ONYX, Theme} from '../../lib/themes';
import {confirm, showMessage} from '../../lib/confirm-dialog.jsx';
import downloadBlob from '../../lib/download-blob.js';
import {getWelcomeSeen, markWelcomeSeen} from '../../lib/onboarding-presets';

/* eslint-disable react/jsx-no-bind */

import {isRendererSupported, isBrowserSupported} from '../../lib/tw-environment-support-prober';

import styles from './gui.css';
import addExtensionIcon from './icon--extensions.svg';
import codeIcon from '!../../lib/tw-recolor/build!./icon--code.svg';
import costumesIcon from '!../../lib/tw-recolor/build!./icon--costumes.svg';
import soundsIcon from '!../../lib/tw-recolor/build!./icon--sounds.svg';

const messages = defineMessages({
    addExtension: {
        id: 'gui.gui.addExtension',
        description: 'Button to add an extension in the target pane',
        defaultMessage: 'Add Extension'
    },
    replaceProjectWarning: {
        id: 'gui.menuBar.replaceProjectWarning',
        defaultMessage: 'Replace the current project? Unsaved changes will be lost.',
        description: 'Confirmation before replacing a dirty project from the welcome page'
    },
    discardPageTitle: {
        id: 'tw.workspace.discardTitle',
        defaultMessage: 'Leave this page?',
        description: 'Confirm navigation away from a dirty workspace page'
    },
    discardPageMessage: {
        id: 'tw.workspace.discardMessage',
        defaultMessage: 'Your unsaved addon settings will be discarded.',
        description: 'Dirty workspace page navigation warning'
    },
    discard: {
        id: 'tw.workspace.discard',
        defaultMessage: 'Discard and leave',
        description: 'Confirm discarding unsaved page changes'
    },
    cancel: {
        id: 'tw.workspace.cancel',
        defaultMessage: 'Cancel',
        description: 'Cancel workspace navigation'
    },
    presetReady: {
        id: 'tw.welcome.presetReady',
        defaultMessage: 'Your preset is ready. You can change the theme and workspace tabs anytime.',
        description: 'Notification after applying onboarding presets'
    },
    reloadTitle: {
        id: 'tw.addons.reloadTitle',
        defaultMessage: 'Reload the editor?',
        description: 'Confirm reloading the editor after addon changes'
    },
    reloadMessage: {
        id: 'tw.addons.reloadMessage',
        defaultMessage: 'Reloading discards unsaved project changes. Save your project first if needed.',
        description: 'Warning before reloading the editor for addon changes'
    },
    reload: {
        id: 'tw.addons.reload',
        defaultMessage: 'Reload now',
        description: 'Confirm editor reload'
    }
});

// tw: allow overriding the fullscreen background color via URL parameter.
// Otherwise the color comes from the themed --fullscreen-background CSS
// variable (see gui.css and src/lib/themes/guiHelpers.js), which follows the
// light/dark theme at runtime instead of being fixed at module load.
const getFullscreenBackgroundOverride = () => {
    const params = new URLSearchParams(location.search);
    if (params.has('fullscreen-background')) {
        return params.get('fullscreen-background');
    }
    return null;
};

const fullscreenBackgroundOverride = getFullscreenBackgroundOverride();

const GUIComponent = props => {
    const {
        accountNavOpen,
        activeTabIndex,
        activePage,
        addonFocusId,
        settingsSection,
        initialTab,
        alertsVisible,
        authorId,
        authorThumbnailUrl,
        authorUsername,
        basePath,
        backdropLibraryVisible,
        backpackHost,
        backpackVisible,
        blocksId,
        blocksTabVisible,
        cardsVisible,
        canChangeLanguage,
        canChangeTheme,
        canCreateNew,
        canEditTitle,
        canManageFiles,
        canRemix,
        canSave,
        canCreateCopy,
        canShare,
        canUseCloud,
        children,
        connectionModalVisible,
        costumeLibraryVisible,
        costumesTabVisible,
        enableCommunity,
        intl,
        isEmbedded,
        isFullScreen,
        isPlayerOnly,
        isRtl,
        isShared,
        isShowingProject,
        isWindowFullScreen,
        isTelemetryEnabled,
        isTotallyNormal,
        loading,
        logo,
        renderLogin,
        onClickAbout,
        onClickAccountNav,
        onCloseAccountNav,
        onClickAddonSettings,
        onClickDesktopSettings,
        onClickNewWindow,
        onClickPackager,
        onLogOut,
        onOpenRegistration,
        onToggleLoginOpen,
        onActivateCostumesTab,
        onActivateSoundsTab,
        onActivateTab,
        onClickLogo,
        onExtensionButtonClick,
        onOpenCustomExtensionModal,
        onProjectTelemetryEvent,
        onOpenSettingsPage,
        onOpenAdvancedSettings,
        onCloseWorkspacePage,
        onSetInitialTab,
        onClearInitialTab,
        onChangeTheme,
        projectChanged,
        projectId,
        onClickNew,
        locale,
        onRequestCloseBackdropLibrary,
        onRequestCloseCostumeLibrary,
        onRequestCloseTelemetryModal,
        onSeeCommunity,
        onShare,
        onShowPrivacyPolicy,
        onStartSelectingFileUpload,
        onTelemetryModalCancel,
        onTelemetryModalOptIn,
        onTelemetryModalOptOut,
        securityManager,
        showComingSoon,
        showOpenFilePicker,
        showSaveFilePicker,
        soundsTabVisible,
        targetIsStage,
        telemetryModalVisible,
        theme,
        tipsLibraryVisible,
        usernameModalVisible,
        settingsModalVisible,
        customExtensionModalVisible,
        fontsModalVisible,
        unknownPlatformModalVisible,
        invalidProjectModalVisible,
        vm,
        ...componentProps
    } = omit(props, 'dispatch');
    if (children) {
        return <Box {...componentProps}>{children}</Box>;
    }

    const [welcomeVisible, setWelcomeVisible] = React.useState(() => (
        !isPlayerOnly && projectId === '0' && !getWelcomeSeen()
    ));
    const [addonPageDirty, setAddonPageDirty] = React.useState(false);
    const pageActive = welcomeVisible || activePage !== WORKSPACE_PAGE.EDITOR;

    const runGuardedNavigation = React.useCallback(async action => {
        if (addonPageDirty) {
            const shouldContinue = await confirm({
                title: intl.formatMessage(messages.discardPageTitle),
                message: intl.formatMessage(messages.discardPageMessage),
                confirmLabel: intl.formatMessage(messages.discard),
                cancelLabel: intl.formatMessage(messages.cancel),
                danger: true
            });
            if (!shouldContinue) return false;
            setAddonPageDirty(false);
        }
        action();
        return true;
    }, [addonPageDirty, intl]);

    React.useEffect(() => {
        if (activePage !== WORKSPACE_PAGE.ADDONS) setAddonPageDirty(false);
    }, [activePage]);

    React.useEffect(() => {
        if (!isPlayerOnly && projectId === '0' && !welcomeVisible && !getWelcomeSeen()) {
            setWelcomeVisible(true);
        }
    }, [isPlayerOnly, projectId, welcomeVisible]);

    React.useEffect(() => {
        if (initialTab !== null && typeof initialTab !== 'undefined' && isShowingProject) {
            onClearInitialTab();
        }
    }, [initialTab, isShowingProject, onClearInitialTab]);

    const finishWelcome = () => {
        markWelcomeSeen();
        setWelcomeVisible(false);
    };

    const completeWelcome = preset => {
        finishWelcome();
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const gui = preset.guiMode === GUI_AUTO ? (systemDark ? GUI_ONYX : GUI_LUMEN) : preset.guiMode;
        onChangeTheme(theme.set('gui', gui), preset.guiMode);
        onSetInitialTab(preset.tabIndex);
        if (preset.tabIndex === COSTUMES_TAB_INDEX) {
            onActivateCostumesTab();
        } else if (preset.tabIndex === SOUNDS_TAB_INDEX) {
            onActivateSoundsTab();
        } else {
            onActivateTab(preset.tabIndex);
        }
        showMessage(intl.formatMessage(messages.presetReady));
    };

    const skipWelcome = () => finishWelcome();

    const welcomeNewProject = async () => {
        if (projectChanged && !canCreateNew) {
            const ready = await confirm({
                message: intl.formatMessage(messages.replaceProjectWarning),
                danger: true
            });
            if (!ready) return;
        }
        finishWelcome();
        onClickNew(canSave && canCreateNew);
    };

    const welcomeOpenProject = () => {
        finishWelcome();
        onStartSelectingFileUpload();
    };

    const welcomeExample = () => {
        finishWelcome();
        window.open('https://scratch.mit.edu/ideas', '_blank', 'noopener');
    };

    const guardedOpenSettings = section => runGuardedNavigation(() => onOpenSettingsPage(section));
    const guardedOpenAdvanced = () => runGuardedNavigation(onOpenAdvancedSettings);
    const guardedOpenAddons = addonId => runGuardedNavigation(() => onClickAddonSettings(addonId));
    const guardedClosePage = () => runGuardedNavigation(onCloseWorkspacePage);

    const activateTabByIndex = React.useCallback(index => {
        // Costumes and Sounds go through their own handlers because those
        // containers run extra logic first (activate the paint editor, stop the
        // sound editor); Code is a plain dispatch.
        if (index === COSTUMES_TAB_INDEX) {
            onActivateCostumesTab();
        } else if (index === SOUNDS_TAB_INDEX) {
            onActivateSoundsTab();
        } else {
            onActivateTab(index);
        }
    }, [onActivateTab, onActivateCostumesTab, onActivateSoundsTab]);

    // Stage 2 capsule segmented bar: a pill slides between the selected tabs.
    // The indicator is an extra child rendered *after* the three li tabs, so
    // the frozen ul.children[2] hook (src/addons/api.js afterSoundTab) still
    // points at the Sounds tab. Its geometry comes from the real tab rects so
    // translated labels (Code/Costumes/Sounds lengths differ per locale) and
    // the variable-manager addon's extra tab stay aligned.
    // react-tabs' TabList is a class component that does not forward refs, so
    // the ul is found by its stable id instead of a React ref.
    const [tabIndicator, setTabIndicator] = React.useState({
        left: 0,
        width: 0,
        height: 0,
        ready: false
    });

    const measureTabIndicator = React.useCallback(() => {
        const tabList = document.getElementById('workspace-tab-list');
        if (!tabList) return;
        const tabItems = Array.from(tabList.children).filter(child => child.tagName === 'LI');
        const selectedTab = tabItems[activeTabIndex];
        if (!selectedTab) return;
        const listRect = tabList.getBoundingClientRect();
        const tabRect = selectedTab.getBoundingClientRect();
        setTabIndicator(previous => {
            const next = {
                left: tabRect.left - listRect.left + tabList.scrollLeft,
                width: tabRect.width,
                height: tabRect.height,
                ready: true
            };
            if (previous.ready &&
                previous.left === next.left &&
                previous.width === next.width &&
                previous.height === next.height) {
                return previous;
            }
            return next;
        });
    }, [activeTabIndex]);

    React.useLayoutEffect(() => {
        measureTabIndicator();
    }, [measureTabIndicator, targetIsStage, intl.locale]);

    React.useEffect(() => {
        const tabList = document.getElementById('workspace-tab-list');
        let observer;
        if (tabList && typeof ResizeObserver !== 'undefined') {
            // Window/sidebar width changes move the tabs; re-measure so the
            // indicator stays glued to the selected tab while resizing.
            observer = new ResizeObserver(() => measureTabIndicator());
            observer.observe(tabList);
        }
        return () => {
            if (observer) observer.disconnect();
        };
    }, [measureTabIndicator]);

    const tabClassNames = {
        tabs: styles.tabs,
        tab: classNames(tabStyles.reactTabsTab, styles.tab),
        tabList: classNames(tabStyles.reactTabsTabList, styles.tabList),
        tabPanel: classNames(tabStyles.reactTabsTabPanel, styles.tabPanel),
        tabPanelSelected: classNames(tabStyles.reactTabsTabPanelSelected, styles.isSelected),
        tabSelected: classNames(tabStyles.reactTabsTabSelected, styles.isSelected)
    };

    // Stage 2 slice C: the stage column is fluid, so there is no window-width
    // breakpoint and no resolved stage size mode anymore. Blocks/TargetPane
    // still take a stageSize enum prop; they get the canonical editor mode.
    const alwaysEnabledModals = (
        <React.Fragment>
            <TWSecurityManager securityManager={securityManager} />
            <TWRestorePointManager />
            {usernameModalVisible && <TWUsernameModal />}
            {settingsModalVisible && <TWSettingsModal />}
            {customExtensionModalVisible && <TWCustomExtensionModal />}
            {fontsModalVisible && <TWFontsModal />}
            {unknownPlatformModalVisible && <TWUnknownPlatformModal />}
            {invalidProjectModalVisible && <TWInvalidProjectModal />}
        </React.Fragment>
    );

    if (isPlayerOnly) {
        return (
            <React.Fragment>
                {/* TW: When the window is fullscreen, use an element to display the background color */}
                {/* The default color for transparency is inconsistent between browsers and there isn't an existing */}
                {/* element for us to style that fills the entire screen. */}
                {isWindowFullScreen ? (
                    <div
                        className={styles.fullscreenBackground}
                        style={
                            fullscreenBackgroundOverride ? {
                                backgroundColor: fullscreenBackgroundOverride
                            } : null
                        }
                    />
                ) : null}
                <StageWrapper
                    isFullScreen={isFullScreen}
                    isEmbedded={isEmbedded}
                    isRendererSupported={isRendererSupported()}
                    isRtl={isRtl}
                    loading={loading}
                    vm={vm}
                >
                    {alertsVisible ? (
                        <Alerts className={styles.alertsContainer} />
                    ) : null}
                </StageWrapper>
                {alwaysEnabledModals}
            </React.Fragment>
        );
    }

    return (
        <Box
            className={styles.pageWrapper}
            dir={isRtl ? 'rtl' : 'ltr'}
            // Stage 1 (ui-rewrite-plan §1.5): no fixed 1024x640 root
            // minimum. The old inline minWidth/minHeight forced overflow
            // (and the "doubling up" horizontal scrollbars) instead of
            // letting panes shrink fluidly; min sizes now live in
            // gui.css (.page-wrapper/.sidebar/.body-wrapper panes: 0).
            // Fluid stage sizing itself is stage 2.
            {...componentProps}
        >
            {alwaysEnabledModals}
            {telemetryModalVisible ? (
                <TelemetryModal
                    isRtl={isRtl}
                    isTelemetryEnabled={isTelemetryEnabled}
                    onCancel={onTelemetryModalCancel}
                    onOptIn={onTelemetryModalOptIn}
                    onOptOut={onTelemetryModalOptOut}
                    onRequestClose={onRequestCloseTelemetryModal}
                    onShowPrivacyPolicy={onShowPrivacyPolicy}
                />
            ) : null}
            {isBrowserSupported() ? null : (
                <BrowserModal
                    isRtl={isRtl}
                    onClickDesktopSettings={onClickDesktopSettings}
                />
            )}
            {tipsLibraryVisible ? (
                <TipsLibrary />
            ) : null}
            {cardsVisible ? (
                <Cards />
            ) : null}
            {connectionModalVisible ? (
                <ConnectionModal
                    vm={vm}
                />
            ) : null}
            {costumeLibraryVisible ? (
                <CostumeLibrary
                    vm={vm}
                    onRequestClose={onRequestCloseCostumeLibrary}
                />
            ) : null}
            {backdropLibraryVisible ? (
                <BackdropLibrary
                    vm={vm}
                    onRequestClose={onRequestCloseBackdropLibrary}
                />
            ) : null}
            {/* Stage 1 sidebar shell: fluid ~20% rail (clamp in
                    gui.css .sidebar) containing the existing MenuBar, which
                    already carries the menu rail and the project block
                    (title field + save status). Nav accordions, backpack
                    dock and footer land here in stage 3; the className prop
                    (gui_menu-bar-position hook) stays on MenuBar itself. */}
            <Box className={styles.sidebar}>
                <MenuBar
                    accountNavOpen={accountNavOpen}
                    authorId={authorId}
                    authorThumbnailUrl={authorThumbnailUrl}
                    authorUsername={authorUsername}
                    canChangeLanguage={canChangeLanguage}
                    canChangeTheme={canChangeTheme}
                    canCreateCopy={canCreateCopy}
                    canCreateNew={canCreateNew}
                    canEditTitle={canEditTitle}
                    canManageFiles={canManageFiles}
                    canRemix={canRemix}
                    canSave={canSave}
                    canShare={canShare}
                    className={styles.menuBarPosition}
                    enableCommunity={enableCommunity}
                    isShared={isShared}
                    isTotallyNormal={isTotallyNormal}
                    logo={logo}
                    renderLogin={renderLogin}
                    showComingSoon={showComingSoon}
                    showOpenFilePicker={showOpenFilePicker}
                    showSaveFilePicker={showSaveFilePicker}
                    onClickAbout={onClickAbout}
                    onClickAccountNav={onClickAccountNav}
                    onClickAddonSettings={guardedOpenAddons}
                    onClickDesktopSettings={onClickDesktopSettings}
                    onClickNewWindow={onClickNewWindow}
                    onClickPackager={onClickPackager}
                    onClickLogo={onClickLogo}
                    onCloseAccountNav={onCloseAccountNav}
                    onLogOut={onLogOut}
                    onOpenRegistration={onOpenRegistration}
                    onOpenSettingsPage={guardedOpenSettings}
                    onOpenAdvancedSettings={guardedOpenAdvanced}
                    onProjectTelemetryEvent={onProjectTelemetryEvent}
                    onSeeCommunity={onSeeCommunity}
                    onShare={onShare}
                    onStartSelectingFileUpload={onStartSelectingFileUpload}
                    onToggleLoginOpen={onToggleLoginOpen}
                    activePage={activePage}
                    settingsSection={settingsSection}
                    projectChanged={projectChanged}
                >
                    {backpackVisible ? (
                        <Backpack host={backpackHost} />
                    ) : null}
                </MenuBar>
            </Box>
            {/* Right workspace (gui.css .body-wrapper): the only work
                    surface beside the sidebar. Stage 2: the react-tabs root
                    now wraps the whole workspace so its TabList can sit at
                    the top as a horizontal capsule segmented bar; the
                    editor/stage panes live below it in .flex-wrapper. The
                    addon-facing ul/li identity and child order stay intact
                    (ui-rewrite-plan §1.7: api.js reads ul.children[2]). */}
            <Box
                className={classNames(styles.bodyWrapper, {
                    [styles.bodyWrapperPageActive]: pageActive
                })}
            >
                <Tabs
                    forceRenderTabPanel
                    className={classNames(tabClassNames.tabs, {
                        [styles.tabsCostumes]: activeTabIndex === COSTUMES_TAB_INDEX,
                        [styles.tabsSounds]: activeTabIndex === SOUNDS_TAB_INDEX,
                        [styles.tabsPageHidden]: pageActive
                    })}
                    selectedIndex={activeTabIndex}
                    selectedTabClassName={tabClassNames.tabSelected}
                    selectedTabPanelClassName={tabClassNames.tabPanelSelected}
                    onSelect={activateTabByIndex}
                >
                    <TabList
                        id="workspace-tab-list"
                        className={tabClassNames.tabList}
                    >
                        <Tab className={tabClassNames.tab}>
                            <img
                                draggable={false}
                                src={codeIcon()}
                            />
                            <FormattedMessage
                                defaultMessage="Code"
                                description="Button to get to the code panel"
                                id="gui.gui.codeTab"
                            />
                        </Tab>
                        <Tab
                            className={tabClassNames.tab}
                        >
                            <img
                                draggable={false}
                                src={costumesIcon()}
                            />
                            {targetIsStage ? (
                                <FormattedMessage
                                    defaultMessage="Backdrops"
                                    description="Button to get to the backdrops panel"
                                    id="gui.gui.backdropsTab"
                                />
                            ) : (
                                <FormattedMessage
                                    defaultMessage="Costumes"
                                    description="Button to get to the costumes panel"
                                    id="gui.gui.costumesTab"
                                />
                            )}
                        </Tab>
                        <Tab
                            className={tabClassNames.tab}
                        >
                            <img
                                draggable={false}
                                src={soundsIcon()}
                            />
                            <FormattedMessage
                                defaultMessage="Sounds"
                                description="Button to get to the sounds panel"
                                id="gui.gui.soundsTab"
                            />
                        </Tab>
                        <span
                            aria-hidden="true"
                            className={classNames(
                                styles.tabIndicator,
                                tabIndicator.ready && styles.tabIndicatorReady
                            )}
                            style={{
                                '--tab-indicator-left': `${tabIndicator.left}px`,
                                '--tab-indicator-width': `${tabIndicator.width}px`,
                                '--tab-indicator-height': `${tabIndicator.height}px`
                            }}
                        />
                    </TabList>
                    <Box className={styles.flexWrapper}>
                        <Box className={styles.editorWrapper}>
                            <TabPanel className={tabClassNames.tabPanel}>
                                <Box className={styles.blocksWrapper}>
                                    <Blocks
                                        key={`${blocksId}/${theme.id}`}
                                        canUseCloud={canUseCloud}
                                        grow={1}
                                        isVisible={blocksTabVisible}
                                        options={{
                                            media: `${basePath}static/${theme.getBlocksMediaFolder()}/`
                                        }}
                                        stageSize={STAGE_DISPLAY_SIZES.full}
                                        onOpenCustomExtensionModal={onOpenCustomExtensionModal}
                                        theme={theme}
                                        vm={vm}
                                    />
                                </Box>
                                <Box className={styles.extensionButtonContainer}>
                                    <button
                                        className={styles.extensionButton}
                                        title={intl.formatMessage(messages.addExtension)}
                                        onClick={onExtensionButtonClick}
                                    >
                                        <img
                                            className={styles.extensionButtonIcon}
                                            draggable={false}
                                            src={addExtensionIcon}
                                        />
                                    </button>
                                </Box>
                                <Box className={styles.watermark}>
                                    <Watermark />
                                </Box>
                            </TabPanel>
                            <TabPanel className={tabClassNames.tabPanel}>
                                {costumesTabVisible ? <CostumeTab
                                    vm={vm}
                                /> : null}
                            </TabPanel>
                            <TabPanel className={tabClassNames.tabPanel}>
                                {soundsTabVisible ? <SoundTab vm={vm} /> : null}
                            </TabPanel>
                        </Box>

                        <Box className={styles.stageAndTargetWrapper}>
                            <StageWrapper
                                isFullScreen={isFullScreen}
                                isRendererSupported={isRendererSupported()}
                                isRtl={isRtl}
                                vm={vm}
                            />
                            <Box className={styles.targetWrapper}>
                                <TargetPane
                                    stageSize={STAGE_DISPLAY_SIZES.full}
                                    vm={vm}
                                />
                            </Box>
                        </Box>
                    </Box>
                </Tabs>
                {activePage === WORKSPACE_PAGE.SETTINGS ? (
                    <SettingsPage
                        onClosePage={guardedClosePage}
                        section={settingsSection}
                    />
                ) : null}
                {activePage === WORKSPACE_PAGE.ADDONS ? (
                    <AddonSettings
                        embedded
                        initialAddonId={addonFocusId}
                        locale={locale}
                        theme={theme}
                        onDirtyChange={setAddonPageDirty}
                        onExportSettings={settings => {
                            const blob = new Blob([JSON.stringify(settings)], {type: 'application/json'});
                            downloadBlob('turbowarp-addon-settings.json', blob);
                        }}
                        onReloadRequest={() => {
                            if (projectChanged || addonPageDirty) {
                                return confirm({
                                    title: intl.formatMessage(messages.reloadTitle),
                                    message: intl.formatMessage(messages.reloadMessage),
                                    confirmLabel: intl.formatMessage(messages.reload),
                                    cancelLabel: intl.formatMessage(messages.cancel),
                                    danger: true
                                });
                            }
                            return true;
                        }}
                    />
                ) : null}
                {welcomeVisible ? (
                    <Welcome
                        onComplete={completeWelcome}
                        onSkip={skipWelcome}
                        onNewProject={welcomeNewProject}
                        onOpenProject={welcomeOpenProject}
                        onExample={welcomeExample}
                    />
                ) : null}
                {alertsVisible ? (
                    <Alerts className={styles.alertsContainer} />
                ) : null}
                {loading ? <WorkspaceSkeleton /> : null}
                <div
                    className={styles.modalHost}
                    data-right-workspace-host="true"
                />
            </Box>
            <DragLayer />
        </Box>
    );
};

GUIComponent.propTypes = {
    accountNavOpen: PropTypes.bool,
    activeTabIndex: PropTypes.number,
    activePage: PropTypes.string,
    addonFocusId: PropTypes.string,
    settingsSection: PropTypes.string,
    initialTab: PropTypes.number,
    authorId: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]), // can be false
    authorThumbnailUrl: PropTypes.string,
    authorUsername: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]), // can be false
    backdropLibraryVisible: PropTypes.bool,
    backpackHost: PropTypes.string,
    backpackVisible: PropTypes.bool,
    basePath: PropTypes.string,
    blocksTabVisible: PropTypes.bool,
    blocksId: PropTypes.string,
    canChangeLanguage: PropTypes.bool,
    canChangeTheme: PropTypes.bool,
    canCreateCopy: PropTypes.bool,
    canCreateNew: PropTypes.bool,
    canEditTitle: PropTypes.bool,
    canManageFiles: PropTypes.bool,
    canRemix: PropTypes.bool,
    canSave: PropTypes.bool,
    canShare: PropTypes.bool,
    canUseCloud: PropTypes.bool,
    cardsVisible: PropTypes.bool,
    children: PropTypes.node,
    costumeLibraryVisible: PropTypes.bool,
    costumesTabVisible: PropTypes.bool,
    enableCommunity: PropTypes.bool,
    intl: intlShape.isRequired,
    isCreating: PropTypes.bool,
    isEmbedded: PropTypes.bool,
    isFullScreen: PropTypes.bool,
    isPlayerOnly: PropTypes.bool,
    isRtl: PropTypes.bool,
    isShared: PropTypes.bool,
    isShowingProject: PropTypes.bool,
    isWindowFullScreen: PropTypes.bool,
    isTotallyNormal: PropTypes.bool,
    loading: PropTypes.bool,
    locale: PropTypes.string,
    logo: PropTypes.string,
    onActivateCostumesTab: PropTypes.func,
    onActivateSoundsTab: PropTypes.func,
    onActivateTab: PropTypes.func,
    onClickAccountNav: PropTypes.func,
    onClickAddonSettings: PropTypes.func,
    onClickDesktopSettings: PropTypes.func,
    onClickNew: PropTypes.func,
    onClickNewWindow: PropTypes.func,
    onClickPackager: PropTypes.func,
    onClickLogo: PropTypes.func,
    onCloseAccountNav: PropTypes.func,
    onExtensionButtonClick: PropTypes.func,
    onOpenCustomExtensionModal: PropTypes.func,
    onLogOut: PropTypes.func,
    onChangeTheme: PropTypes.func,
    onOpenRegistration: PropTypes.func,
    onOpenSettingsPage: PropTypes.func,
    onOpenAdvancedSettings: PropTypes.func,
    onCloseWorkspacePage: PropTypes.func,
    onSetSettingsSection: PropTypes.func,
    onSetInitialTab: PropTypes.func,
    onClearInitialTab: PropTypes.func,
    onRequestCloseBackdropLibrary: PropTypes.func,
    onRequestCloseCostumeLibrary: PropTypes.func,
    onRequestCloseTelemetryModal: PropTypes.func,
    onSeeCommunity: PropTypes.func,
    onShare: PropTypes.func,
    onShowPrivacyPolicy: PropTypes.func,
    onStartSelectingFileUpload: PropTypes.func,
    onTabSelect: PropTypes.func,
    onTelemetryModalCancel: PropTypes.func,
    onTelemetryModalOptIn: PropTypes.func,
    onTelemetryModalOptOut: PropTypes.func,
    onToggleLoginOpen: PropTypes.func,
    projectChanged: PropTypes.bool,
    projectId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    renderLogin: PropTypes.func,
    securityManager: PropTypes.shape({}),
    showComingSoon: PropTypes.bool,
    showOpenFilePicker: PropTypes.func,
    showSaveFilePicker: PropTypes.func,
    soundsTabVisible: PropTypes.bool,
    targetIsStage: PropTypes.bool,
    telemetryModalVisible: PropTypes.bool,
    theme: PropTypes.instanceOf(Theme),
    tipsLibraryVisible: PropTypes.bool,
    usernameModalVisible: PropTypes.bool,
    settingsModalVisible: PropTypes.bool,
    customExtensionModalVisible: PropTypes.bool,
    fontsModalVisible: PropTypes.bool,
    unknownPlatformModalVisible: PropTypes.bool,
    invalidProjectModalVisible: PropTypes.bool,
    vm: PropTypes.instanceOf(VM).isRequired
};
GUIComponent.defaultProps = {
    activePage: 'editor',
    addonFocusId: null,
    backpackHost: null,
    backpackVisible: false,
    basePath: './',
    blocksId: 'original',
    canChangeLanguage: true,
    canChangeTheme: true,
    canCreateNew: false,
    canEditTitle: false,
    canManageFiles: true,
    canRemix: false,
    canSave: false,
    canCreateCopy: false,
    canShare: false,
    canUseCloud: false,
    enableCommunity: false,
    isCreating: false,
    isShared: false,
    isTotallyNormal: false,
    loading: false,
    locale: 'en',
    showComingSoon: false,
    onClickNew: () => {},
    onChangeTheme: () => {},
    onOpenSettingsPage: () => {},
    onOpenAdvancedSettings: () => {},
    onCloseWorkspacePage: () => {},
    onSetSettingsSection: () => {},
    onSetInitialTab: () => {},
    onClearInitialTab: () => {}
};

const mapStateToProps = state => ({
    isWindowFullScreen: state.scratchGui.tw.isWindowFullScreen,
    // This is the button's mode, as opposed to the actual current state
    blocksId: state.scratchGui.timeTravel.year.toString(),
    theme: state.scratchGui.theme.theme
});

export default injectIntl(connect(
    mapStateToProps
)(GUIComponent));
