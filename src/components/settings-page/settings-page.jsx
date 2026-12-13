import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage, defineMessages, injectIntl, intlShape} from 'react-intl';
import locales from '@turbowarp/scratch-l10n';

import {AdvancedSettingsContent} from '../../containers/tw-settings-modal.jsx';
import {
    BLOCKS_CUSTOM,
    BLOCKS_DARK,
    BLOCKS_HIGH_CONTRAST,
    BLOCKS_THREE,
    GUI_AUTO,
    GUI_HEARTH,
    GUI_LUMEN,
    GUI_ONYX,
    Theme,
    detectUiContrast,
    onUiContrastChange,
    persistUiContrast
} from '../../lib/themes/index.js';
import {detectGuiTheme} from '../../lib/themes/themePersistance.js';
import {SETTINGS_SECTION} from '../../reducers/workspace-page';

import styles from './settings-page.css';

/* eslint-disable react/jsx-no-bind */

const messages = defineMessages({
    title: {
        id: 'tw.settings.title',
        defaultMessage: 'Settings',
        description: 'Settings page title'
    },
    subtitle: {
        id: 'tw.settings.subtitle',
        defaultMessage: 'Configure Surge Editor to fit the way you work.',
        description: 'Settings page subtitle'
    },
    search: {
        id: 'tw.settings.search',
        defaultMessage: 'Search settings…',
        description: 'Settings navigation search placeholder'
    },
    back: {
        id: 'tw.settings.back',
        defaultMessage: 'Back to editor',
        description: 'Close settings page and return to the workspace'
    },
    general: {
        id: 'tw.settings.group.general',
        defaultMessage: 'General',
        description: 'General settings navigation group'
    },
    editor: {
        id: 'tw.settings.group.editor',
        defaultMessage: 'Editor',
        description: 'Editor settings navigation group'
    },
    advanced: {
        id: 'tw.settings.group.advanced',
        defaultMessage: 'Advanced',
        description: 'Advanced settings navigation group'
    },
    language: {
        id: 'tw.settings.language.title',
        defaultMessage: 'Language',
        description: 'Language settings section title'
    },
    languageDescription: {
        id: 'tw.settings.language.description',
        defaultMessage: 'Choose the language used by the editor interface.',
        description: 'Language settings section description'
    },
    theme: {
        id: 'tw.settings.theme.title',
        defaultMessage: 'Interface theme',
        description: 'Interface theme settings section title'
    },
    themeDescription: {
        id: 'tw.settings.theme.description',
        defaultMessage: 'Pick a light, dark, or system-matched appearance.',
        description: 'Interface theme settings section description'
    },
    mode: {
        id: 'tw.settings.theme.mode',
        defaultMessage: 'Appearance mode',
        description: 'Theme appearance mode label'
    },
    system: {
        id: 'tw.settings.theme.system',
        defaultMessage: 'System',
        description: 'Follow system color scheme'
    },
    light: {
        id: 'tw.settings.theme.light',
        defaultMessage: 'Light',
        description: 'Light appearance mode'
    },
    dark: {
        id: 'tw.settings.theme.dark',
        defaultMessage: 'Dark',
        description: 'Dark appearance mode'
    },
    darkTheme: {
        id: 'tw.settings.theme.darkTheme',
        defaultMessage: 'Dark theme',
        description: 'Dark theme variant label'
    },
    contrast: {
        id: 'tw.settings.theme.contrast',
        defaultMessage: 'Interface contrast',
        description: 'UI-only contrast setting label'
    },
    contrastDescription: {
        id: 'tw.settings.theme.contrastDescription',
        defaultMessage: 'Adjusts interface surfaces and text without changing stage or block colors.',
        description: 'UI-only contrast setting description'
    },
    blocks: {
        id: 'tw.settings.blocks.title',
        defaultMessage: 'Block colors',
        description: 'Block color settings section title'
    },
    blocksDescription: {
        id: 'tw.settings.blocks.description',
        defaultMessage: 'Choose the palette used for block categories and the stage.',
        description: 'Block color settings section description'
    },
    advancedTitle: {
        id: 'tw.settings.advanced.title',
        defaultMessage: 'Advanced',
        description: 'Advanced settings page title'
    },
    advancedDescription: {
        id: 'tw.settings.advanced.description',
        defaultMessage: 'Runtime, compiler, and workspace behavior.',
        description: 'Advanced settings page description'
    },
    extensionLibrary: {
        id: 'tw.settings.advanced.extensions',
        defaultMessage: 'Extension library',
        description: 'Open the VM extension library from advanced settings'
    },
    extensionDescription: {
        id: 'tw.settings.advanced.extensionsDescription',
        defaultMessage: 'Add hardware and service extensions to the block categories.',
        description: 'Extension library entry description'
    }
});

const sections = [
    {id: SETTINGS_SECTION.LANGUAGE, group: 'general', message: messages.language},
    {id: SETTINGS_SECTION.THEME, group: 'general', message: messages.theme},
    {id: SETTINGS_SECTION.BLOCKS, group: 'editor', message: messages.blocks},
    {id: SETTINGS_SECTION.ADVANCED, group: 'advanced', message: messages.advancedTitle}
];

const blockOptions = [
    {id: BLOCKS_THREE, message: {id: 'tw.blockColors.three', defaultMessage: 'Original'}},
    {id: BLOCKS_HIGH_CONTRAST, message: {id: 'tw.blockColors.highContrast', defaultMessage: 'High Contrast'}},
    {id: BLOCKS_DARK, message: {id: 'tw.blockColors.dark', defaultMessage: 'Dark (Beta)'}}
];

const SettingsPage = ({
    intl,
    locale,
    onChangeLocale,
    onChangeTheme,
    onClosePage,
    onOpenAddonSettings,
    onOpenExtensionLibrary,
    onSetSettingsSection,
    section,
    theme
}) => {
    const [query, setQuery] = React.useState('');
    const [contrast, setContrast] = React.useState(detectUiContrast);
    const storedGuiMode = detectGuiTheme();
    const mode = storedGuiMode === GUI_AUTO ? 'system' :
        (storedGuiMode === GUI_LUMEN ? 'light' : 'dark');

    React.useEffect(() => onUiContrastChange(setContrast), []);

    const normalizedQuery = query.trim().toLowerCase();
    const visibleSections = sections.filter(item => (
        !normalizedQuery || item.message.defaultMessage.toLowerCase().includes(normalizedQuery)
    ));
    const currentSection = sections.find(item => item.id === section) || sections[0];

    const selectMode = nextMode => {
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (nextMode === 'system') {
            const nextTheme = theme.set('gui', systemDark ? GUI_ONYX : GUI_LUMEN);
            onChangeTheme(nextTheme, GUI_AUTO);
        } else if (nextMode === 'light') {
            onChangeTheme(theme.set('gui', GUI_LUMEN), GUI_LUMEN);
        } else {
            const nextGui = theme.isDark() ? theme.gui : GUI_ONYX;
            onChangeTheme(theme.set('gui', nextGui), nextGui);
        }
    };

    const selectDarkTheme = gui => onChangeTheme(theme.set('gui', gui), gui);

    const selectBlocks = blocks => {
        if (theme.blocks === BLOCKS_CUSTOM) return;
        onChangeTheme(theme.set('blocks', blocks));
    };

    const renderLanguage = () => (
        <section className={styles.card}>
            <div className={styles.row}>
                <div>
                    <h2><FormattedMessage {...messages.language} /></h2>
                    <p><FormattedMessage {...messages.languageDescription} /></p>
                </div>
                <select
                    aria-label={intl.formatMessage(messages.language)}
                    className={styles.select}
                    value={locale}
                    onChange={event => onChangeLocale(event.target.value)}
                >
                    {Object.keys(locales).map(localeId => (
                        <option
                            key={localeId}
                            value={localeId}
                        >{locales[localeId].name}</option>
                    ))}
                </select>
            </div>
        </section>
    );

    const renderTheme = () => (
        <React.Fragment>
            <section className={styles.card}>
                <div className={styles.sectionHeading}>
                    <h2><FormattedMessage {...messages.mode} /></h2>
                    <p><FormattedMessage {...messages.themeDescription} /></p>
                </div>
                <div className={styles.segmented}>
                    {['system', 'light', 'dark'].map(value => (
                        <button
                            key={value}
                            type="button"
                            className={classNames(styles.segment, {[styles.selected]: mode === value})}
                            aria-pressed={mode === value}
                            onClick={() => selectMode(value)}
                        >
                            <FormattedMessage {...messages[value]} />
                        </button>
                    ))}
                </div>
                {mode === 'dark' ? (
                    <div className={styles.themeChoices}>
                        <button
                            type="button"
                            className={classNames(styles.themeChoice, styles.cold, {
                                [styles.selected]: theme.gui === GUI_ONYX
                            })}
                            aria-pressed={theme.gui === GUI_ONYX}
                            onClick={() => selectDarkTheme(GUI_ONYX)}
                        >
                            <span className={styles.previewBar} />
                            <span className={styles.previewBody} />
                            <strong>{intl.formatMessage({
                                id: 'tw.guiTheme.onyx',
                                defaultMessage: 'A · Cold Gray',
                                description: 'Name of the A cold-gray GUI theme.'
                            })}</strong>
                        </button>
                        <button
                            type="button"
                            className={classNames(styles.themeChoice, styles.warm, {
                                [styles.selected]: theme.gui === GUI_HEARTH
                            })}
                            aria-pressed={theme.gui === GUI_HEARTH}
                            onClick={() => selectDarkTheme(GUI_HEARTH)}
                        >
                            <span className={styles.previewBar} />
                            <span className={styles.previewBody} />
                            <strong>{intl.formatMessage({
                                id: 'tw.guiTheme.hearth',
                                defaultMessage: 'B · Warm Orange',
                                description: 'Name of the B warm-orange GUI theme.'
                            })}</strong>
                        </button>
                    </div>
                ) : null}
            </section>
            <section className={styles.card}>
                <div className={styles.row}>
                    <div>
                        <h2><FormattedMessage {...messages.contrast} /></h2>
                        <p><FormattedMessage {...messages.contrastDescription} /></p>
                    </div>
                    <output className={styles.contrastValue}>{contrast}</output>
                </div>
                <input
                    aria-label={intl.formatMessage(messages.contrast)}
                    className={styles.contrastSlider}
                    type="range"
                    min="0"
                    max="100"
                    value={contrast}
                    onChange={event => {
                        const value = Number(event.target.value);
                        setContrast(value);
                        persistUiContrast(value);
                    }}
                />
            </section>
        </React.Fragment>
    );

    const renderBlocks = () => (
        <section className={styles.card}>
            <div className={styles.sectionHeading}>
                <h2><FormattedMessage {...messages.blocks} /></h2>
                <p><FormattedMessage {...messages.blocksDescription} /></p>
            </div>
            <div className={styles.blockChoices}>
                {blockOptions.map(option => (
                    <button
                        key={option.id}
                        type="button"
                        className={classNames(styles.blockChoice, {
                            [styles.selected]: theme.blocks === option.id
                        })}
                        disabled={theme.blocks === BLOCKS_CUSTOM}
                        aria-pressed={theme.blocks === option.id}
                        onClick={() => selectBlocks(option.id)}
                    >
                        {intl.formatMessage(option.message)}
                    </button>
                ))}
            </div>
            <button
                type="button"
                className={styles.linkButton}
                onClick={() => onOpenAddonSettings('editor-theme3')}
            >
                {intl.formatMessage({
                    id: 'tw.blockColors.custom',
                    defaultMessage: 'Customize in Addon Settings',
                    description: 'Open custom block color settings'
                })}
            </button>
        </section>
    );

    const renderAdvanced = () => (
        <React.Fragment>
            <section className={styles.card}>
                <div className={styles.row}>
                    <div>
                        <h2><FormattedMessage {...messages.extensionLibrary} /></h2>
                        <p><FormattedMessage {...messages.extensionDescription} /></p>
                    </div>
                    <button
                        type="button"
                        className={styles.actionButton}
                        onClick={onOpenExtensionLibrary}
                    >
                        <FormattedMessage {...messages.extensionLibrary} />
                    </button>
                </div>
            </section>
            <AdvancedSettingsContent />
        </React.Fragment>
    );

    const renderSection = () => {
        switch (currentSection.id) {
        case SETTINGS_SECTION.LANGUAGE:
            return renderLanguage();
        case SETTINGS_SECTION.THEME:
            return renderTheme();
        case SETTINGS_SECTION.BLOCKS:
            return renderBlocks();
        case SETTINGS_SECTION.ADVANCED:
            return renderAdvanced();
        default:
            return null;
        }
    };

    return (
        <div className={styles.page}>
            <aside className={styles.navigation}>
                <label className={styles.search}>
                    <span
                        className={styles.searchIcon}
                        aria-hidden="true"
                    >{'⌕'}</span>
                    <input
                        type="search"
                        value={query}
                        placeholder={intl.formatMessage(messages.search)}
                        onChange={event => setQuery(event.target.value)}
                    />
                </label>
                <nav>
                    {['general', 'editor', 'advanced'].map(group => {
                        const items = visibleSections.filter(item => item.group === group);
                        if (!items.length) return null;
                        return (
                            <div
                                key={group}
                                className={styles.navGroup}
                            >
                                <div className={styles.navGroupTitle}>
                                    <FormattedMessage {...messages[group]} />
                                </div>
                                {items.map(item => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className={classNames(styles.navItem, {
                                            [styles.navItemSelected]: currentSection.id === item.id
                                        })}
                                        aria-current={currentSection.id === item.id ? 'page' : null}
                                        onClick={() => onSetSettingsSection(item.id)}
                                    >
                                        <FormattedMessage {...item.message} />
                                    </button>
                                ))}
                            </div>
                        );
                    })}
                </nav>
            </aside>
            <main className={styles.detail}>
                <header className={styles.header}>
                    <div>
                        <h1><FormattedMessage {...currentSection.message} /></h1>
                        <p><FormattedMessage {...messages.subtitle} /></p>
                    </div>
                    <button
                        type="button"
                        className={styles.backButton}
                        onClick={onClosePage}
                    >
                        <FormattedMessage {...messages.back} />
                    </button>
                </header>
                <div className={styles.content}>{renderSection()}</div>
            </main>
        </div>
    );
};

SettingsPage.propTypes = {
    intl: intlShape.isRequired,
    locale: PropTypes.string.isRequired,
    section: PropTypes.string.isRequired,
    theme: PropTypes.instanceOf(Theme).isRequired,
    onChangeLocale: PropTypes.func.isRequired,
    onChangeTheme: PropTypes.func.isRequired,
    onClosePage: PropTypes.func.isRequired,
    onOpenAddonSettings: PropTypes.func.isRequired,
    onOpenExtensionLibrary: PropTypes.func.isRequired,
    onSetSettingsSection: PropTypes.func.isRequired
};

export default injectIntl(SettingsPage);
