/**
 * Copyright (C) 2021-2023 Thomas Weber
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3 as
 * published by the Free Software Foundation.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import Search from './search';
import importedAddons from '../generated/addon-manifests';
import messagesByLocale from '../generated/l10n-settings-entries';
import settingsTranslationsEnglish from './en.json';
import settingsTranslationsOther from './translations.json';
import upstreamMeta from '../generated/upstream-meta.json';
import SettingsStore from '../settings-store-singleton';
import Channels from '../channels';
import extensionImage from './icons/extension.svg';
import brushImage from './icons/brush.svg';
import undoImage from './icons/undo.svg';
import infoImage from './icons/info.svg';
import TWFancyCheckbox from '../../components/tw-fancy-checkbox/checkbox.jsx';
import styles from './settings.css';
import {APP_NAME} from '../../lib/brand.js';

/* eslint-disable no-alert */
/* eslint-disable no-console */
/* eslint-disable react/no-multi-comp */
/* eslint-disable react/jsx-no-bind */

const normalizeLocale = localeCode => (localeCode || 'en').toLowerCase();

// Return fresh objects for each settings instance. In particular, never merge translations into
// the imported English object: one embedded locale must not change another instance's strings.
export const getAddonTranslations = localeCode => {
    const normalizedLocale = normalizeLocale(localeCode);
    const loadMessages = messagesByLocale[normalizedLocale] || messagesByLocale[normalizedLocale.split('-')[0]];
    return loadMessages ? {...loadMessages()} : {};
};

export const getSettingsTranslations = localeCode => {
    const normalizedLocale = normalizeLocale(localeCode);
    const messages = settingsTranslationsOther[normalizedLocale] ||
        settingsTranslationsOther[normalizedLocale.split('-')[0]];
    return {
        ...settingsTranslationsEnglish,
        ...(messages || {})
    };
};

const addonTranslationsPropTypes = {
    addonTranslations: PropTypes.objectOf(PropTypes.string).isRequired
};
const settingsTranslationsPropTypes = {
    settingsTranslations: PropTypes.objectOf(PropTypes.string).isRequired
};
const translationPropTypes = {
    ...addonTranslationsPropTypes,
    ...settingsTranslationsPropTypes
};

const filterAddonsBySupport = () => {
    const supported = {};
    const unsupported = {};
    for (const [id, manifest] of Object.entries(importedAddons)) {
        if (manifest.unsupported) {
            unsupported[id] = manifest;
        } else {
            supported[id] = manifest;
        }
    }
    return {
        supported,
        unsupported
    };
};
const {supported: supportedAddons, unsupported: unsupportedAddons} = filterAddonsBySupport();

const groupAddons = settingsTranslations => {
    const groups = {
        new: {
            label: settingsTranslations.groupNew,
            open: true,
            addons: []
        },
        others: {
            label: settingsTranslations.groupOthers,
            open: true,
            addons: []
        },
        danger: {
            label: settingsTranslations.groupDanger,
            open: false,
            addons: []
        }
    };
    const manifests = Object.values(supportedAddons);
    for (let index = 0; index < manifests.length; index++) {
        const manifest = manifests[index];
        if (manifest.tags.includes('new')) {
            groups.new.addons.push(index);
        } else if (manifest.tags.includes('danger') || manifest.noCompiler) {
            groups.danger.addons.push(index);
        } else {
            groups.others.addons.push(index);
        }
    }
    return groups;
};
const getInitialSearch = ({embedded, initialAddonId}, addonTranslations) => {
    // Embedded instances belong to the editor and must never inspect its URL hash.
    const hash = embedded ? initialAddonId : (initialAddonId || location.hash.substring(1));

    // If the query is an addon ID, it's a better user experience to show the name of the addon
    // in the search bar instead of a ID they won't understand.
    if (hash && Object.prototype.hasOwnProperty.call(importedAddons, hash)) {
        const manifest = importedAddons[hash];
        return addonTranslations[`${hash}/@name`] || manifest.name;
    }

    return embedded ? '' : hash;
};

const clearHash = () => {
    // Don't want to insert unnecssary history entry
    // location.hash = ''; leaves a # in the URL
    if (location.hash !== '') {
        history.replaceState(null, null, `${location.pathname}${location.search}`);
    }
};

const CreditList = ({credits}) => (
    credits.map((author, index) => {
        const isLast = index === credits.length - 1;
        return (
            <span
                className={styles.credit}
                key={index}
            >
                {author.link ? (
                    <a
                        href={author.link}
                        target="_blank"
                        rel="noreferrer"
                    >
                        {author.name}
                    </a>
                ) : (
                    <span>
                        {author.name}
                    </span>
                )}
                {isLast ? null : ', '}
            </span>
        );
    })
);
CreditList.propTypes = {
    credits: PropTypes.arrayOf(PropTypes.shape({
        name: PropTypes.string,
        link: PropTypes.string
    }))
};

const Switch = ({onChange, value, ...props}) => (
    <button
        className={styles.switch}
        state={value ? 'on' : 'off'}
        role="checkbox"
        aria-checked={value ? 'true' : 'false'}
        tabIndex="0"
        onClick={() => onChange(!value)}
        {...props}
    >
        {value ? '✓' : '+'}
    </button>
);
Switch.propTypes = {
    onChange: PropTypes.func,
    value: PropTypes.bool
};

const Select = ({
    onChange,
    value,
    values
}) => (
    <div className={styles.select}>
        {values.map(potentialValue => {
            const id = potentialValue.id;
            const selected = id === value;
            return (
                <button
                    key={id}
                    onClick={() => onChange(id)}
                    className={classNames(styles.selectOption, {[styles.selected]: selected})}
                >
                    {potentialValue.name}
                </button>
            );
        })}
    </div>
);
Select.propTypes = {
    onChange: PropTypes.func,
    value: PropTypes.string,
    values: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string
    }))
};

const Tags = ({manifest, settingsTranslations}) => (
    <span className={styles.tagContainer}>
        {manifest.tags.includes('recommended') && (
            <span className={classNames(styles.tag, styles.tagRecommended)}>
                {settingsTranslations.tagRecommended}
            </span>
        )}
        {manifest.tags.includes('theme') && (
            <span className={classNames(styles.tag, styles.tagTheme)}>
                {settingsTranslations.tagTheme}
            </span>
        )}
        {manifest.tags.includes('beta') && (
            <span className={classNames(styles.tag, styles.tagBeta)}>
                {settingsTranslations.tagBeta}
            </span>
        )}
        {manifest.tags.includes('new') && (
            <span className={classNames(styles.tag, styles.tagNew)}>
                {settingsTranslations.tagNew}
            </span>
        )}
        {manifest.tags.includes('danger') && (
            <span className={classNames(styles.tag, styles.tagDanger)}>
                {settingsTranslations.tagDanger}
            </span>
        )}
    </span>
);
Tags.propTypes = {
    manifest: PropTypes.shape({
        tags: PropTypes.arrayOf(PropTypes.string.isRequired).isRequired
    }).isRequired,
    ...settingsTranslationsPropTypes
};

class TextInput extends React.Component {
    constructor (props) {
        super(props);
        this.handleKeyPress = this.handleKeyPress.bind(this);
        this.handleFocus = this.handleFocus.bind(this);
        this.handleFlush = this.handleFlush.bind(this);
        this.handleChange = this.handleChange.bind(this);
        this.state = {
            value: null,
            focused: false
        };
    }
    handleKeyPress (e) {
        if (e.key === 'Enter') {
            this.handleFlush(e);
            e.target.blur();
        }
    }
    handleFocus () {
        this.setState({
            focused: true
        });
    }
    handleFlush (e) {
        this.setState({
            focused: false
        });
        if (this.state.value === null) {
            return;
        }
        if (this.props.type === 'number') {
            let value = +this.state.value;
            const min = e.target.min;
            const max = e.target.max;
            const step = e.target.step;
            if (min !== '') value = Math.max(min, value);
            if (max !== '') value = Math.min(max, value);
            if (step === '1') value = Math.round(value);
            this.props.onChange(value);
        } else {
            this.props.onChange(this.state.value);
        }
        this.setState({value: null});
    }
    handleChange (e) {
        e.persist();
        this.setState({value: e.target.value}, () => {
            // A change event can be fired when not focused by using the browser's number spinners
            if (!this.state.focused) {
                this.handleFlush(e);
            }
        });
    }
    render () {
        return (
            <input
                {...this.props}
                value={this.state.value === null ? this.props.value : this.state.value}
                onFocus={this.handleFocus}
                onBlur={this.handleFlush}
                onChange={this.handleChange}
                onKeyPress={this.handleKeyPress}
            />
        );
    }
}
TextInput.propTypes = {
    onChange: PropTypes.func.isRequired,
    type: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
};

const ColorInput = props => (
    <input
        type="color"
        id={props.id}
        value={props.value}
        onChange={props.onChange}
    />
);
ColorInput.propTypes = {
    id: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    value: PropTypes.string.isRequired
};

const ResetButton = ({
    addonId,
    settingId,
    forTextInput,
    settingsTranslations
}) => (
    <button
        className={classNames(styles.button, styles.resetSettingButton)}
        onClick={() => SettingsStore.setAddonSetting(addonId, settingId, null)}
        title={settingsTranslations.reset}
        data-for-text-input={forTextInput}
    >
        <img
            src={undoImage}
            alt={settingsTranslations.reset}
            draggable={false}
        />
    </button>
);
ResetButton.propTypes = {
    addonId: PropTypes.string,
    settingId: PropTypes.string,
    forTextInput: PropTypes.bool,
    ...settingsTranslationsPropTypes
};

const Setting = ({
    addonId,
    setting,
    value,
    addonTranslations,
    settingsTranslations
}) => {
    if (!SettingsStore.evaluateCondition(addonId, setting.if)) {
        return null;
    }
    const settingId = setting.id;
    const settingName = addonTranslations[`${addonId}/@settings-name-${settingId}`] || setting.name;
    const uniqueId = `setting/${addonId}/${settingId}`;
    const label = (
        <label
            htmlFor={uniqueId}
            className={styles.settingLabel}
        >
            {settingName}
        </label>
    );
    return (
        <div
            className={styles.setting}
        >
            {setting.type === 'boolean' && (
                <React.Fragment>
                    {label}
                    <TWFancyCheckbox
                        id={uniqueId}
                        checked={value}
                        onChange={e => SettingsStore.setAddonSetting(addonId, settingId, e.target.checked)}
                    />
                </React.Fragment>
            )}
            {(setting.type === 'integer' || setting.type === 'positive_integer') && (
                <React.Fragment>
                    {label}
                    <TextInput
                        id={uniqueId}
                        type="number"
                        min={setting.type === 'positive_integer' ? '0' : setting.min}
                        max={setting.max}
                        step="1"
                        value={value}
                        onChange={newValue => SettingsStore.setAddonSetting(addonId, settingId, newValue)}
                    />
                    <ResetButton
                        addonId={addonId}
                        settingId={settingId}
                        settingsTranslations={settingsTranslations}
                        forTextInput
                    />
                </React.Fragment>
            )}
            {(setting.type === 'string' || setting.type === 'untranslated') && (
                <React.Fragment>
                    {label}
                    <TextInput
                        id={uniqueId}
                        type="text"
                        value={value}
                        onChange={newValue => SettingsStore.setAddonSetting(addonId, settingId, newValue)}
                    />
                    <ResetButton
                        addonId={addonId}
                        settingId={settingId}
                        settingsTranslations={settingsTranslations}
                        forTextInput
                    />
                </React.Fragment>
            )}
            {setting.type === 'color' && (
                <React.Fragment>
                    {label}
                    <ColorInput
                        id={uniqueId}
                        value={value}
                        onChange={e => SettingsStore.setAddonSetting(addonId, settingId, e.target.value)}
                    />
                    <ResetButton
                        addonId={addonId}
                        settingId={settingId}
                        settingsTranslations={settingsTranslations}
                    />
                </React.Fragment>
            )}
            {setting.type === 'select' && (
                <React.Fragment>
                    {label}
                    <Select
                        value={value}
                        values={setting.potentialValues.map(({id, name}) => ({
                            id,
                            name: addonTranslations[`${addonId}/@settings-select-${settingId}-${id}`] || name
                        }))}
                        onChange={v => SettingsStore.setAddonSetting(addonId, settingId, v)}
                        setting={setting}
                    />
                </React.Fragment>
            )}
        </div>
    );
};
Setting.propTypes = {
    addonId: PropTypes.string,
    setting: PropTypes.shape({
        type: PropTypes.string,
        id: PropTypes.string,
        name: PropTypes.string,
        min: PropTypes.number,
        max: PropTypes.number,
        default: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.bool]),
        potentialValues: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string,
            name: PropTypes.string
        })),
        if: PropTypes.shape({
            addonEnabled: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
            // eslint-disable-next-line react/forbid-prop-types
            settings: PropTypes.object
        })
    }),
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.bool, PropTypes.number]),
    ...translationPropTypes
};

const Notice = ({
    type,
    text
}) => (
    <div
        className={styles.notice}
        type={type}
    >
        <img
            className={styles.noticeIcon}
            src={infoImage}
            alt=""
            draggable={false}
        />
        <div>
            {text}
        </div>
    </div>
);
Notice.propTypes = {
    type: PropTypes.string,
    text: PropTypes.string
};

const Presets = ({
    addonId,
    presets,
    addonTranslations,
    settingsTranslations
}) => (
    <div className={classNames(styles.setting, styles.presets)}>
        <div className={styles.settingLabel}>
            {settingsTranslations.presets}
        </div>
        {presets.map(preset => {
            const presetId = preset.id;
            const name = addonTranslations[`${addonId}/@preset-name-${presetId}`] || preset.name;
            const description = addonTranslations[`${addonId}/@preset-description-${presetId}`] || preset.description;
            return (
                <button
                    key={presetId}
                    title={description}
                    className={classNames(styles.button, styles.presetButton)}
                    onClick={() => SettingsStore.applyAddonPreset(addonId, presetId)}
                >
                    {name}
                </button>
            );
        })}
    </div>
);
Presets.propTypes = {
    addonId: PropTypes.string,
    presets: PropTypes.arrayOf(PropTypes.shape({
        name: PropTypes.string,
        id: PropTypes.string,
        description: PropTypes.string,
        values: PropTypes.shape({})
    })),
    ...translationPropTypes
};

const Addon = ({
    id,
    settings,
    manifest,
    extended,
    addonTranslations,
    settingsTranslations
}) => (
    <div className={classNames(styles.addon, {[styles.addonDirty]: settings.dirty})}>
        <div className={styles.addonHeader}>
            <div className={styles.addonTitle}>
                {manifest.tags.includes('theme') ? (
                    <img
                        className={styles.extensionImage}
                        src={brushImage}
                        draggable={false}
                        alt=""
                    />
                ) : (
                    <img
                        className={styles.extensionImage}
                        src={extensionImage}
                        draggable={false}
                        alt=""
                    />
                )}
                <div className={styles.addonTitleText}>
                    {addonTranslations[`${id}/@name`] || manifest.name}
                </div>
                {extended && (
                    <div className={styles.addonId}>
                        {`(${id})`}
                    </div>
                )}
            </div>
            <Tags
                manifest={manifest}
                settingsTranslations={settingsTranslations}
            />
            {!settings.enabled && (
                <div className={styles.inlineDescription}>
                    {addonTranslations[`${id}/@description`] || manifest.description}
                </div>
            )}
            <div className={styles.addonOperations}>
                <div className={styles.addonSwitch}>
                    <Switch
                        value={settings.enabled}
                        onChange={value => {
                            if (
                                !value ||
                                !manifest.tags.includes('danger') ||
                                confirm(settingsTranslations.enableDangerous)
                            ) {
                                SettingsStore.setAddonEnabled(id, value);
                            }
                        }}
                    />
                </div>
                {settings.enabled && manifest.settings && (
                    <button
                        className={styles.resetButton}
                        onClick={() => SettingsStore.resetAddon(id)}
                        title={settingsTranslations.reset}
                    >
                        <img
                            src={undoImage}
                            className={styles.resetButtonImage}
                            alt={settingsTranslations.reset}
                            draggable={false}
                        />
                    </button>
                )}
            </div>
        </div>
        {settings.enabled && (
            <div className={styles.addonDetails}>
                <div className={styles.description}>
                    {addonTranslations[`${id}/@description`] || manifest.description}
                </div>
                {manifest.credits && (
                    <div className={styles.creditContainer}>
                        <span className={styles.creditTitle}>
                            {settingsTranslations.credits}
                        </span>
                        <CreditList credits={manifest.credits} />
                    </div>
                )}
                {manifest.info && (
                    manifest.info.map(info => (
                        <Notice
                            key={info.id}
                            type={info.type}
                            text={addonTranslations[`${id}/@info-${info.id}`] || info.text}
                        />
                    ))
                )}
                {manifest.noCompiler && (
                    <Notice
                        type="warning"
                        text={settingsTranslations.noCompiler}
                    />
                )}
                {manifest.settings && (
                    <div className={styles.settingContainer}>
                        {manifest.settings.map(setting => (
                            <Setting
                                key={setting.id}
                                addonId={id}
                                setting={setting}
                                value={settings[setting.id]}
                                addonTranslations={addonTranslations}
                                settingsTranslations={settingsTranslations}
                            />
                        ))}
                        {manifest.presets && (
                            <Presets
                                addonId={id}
                                presets={manifest.presets}
                                addonTranslations={addonTranslations}
                                settingsTranslations={settingsTranslations}
                            />
                        )}
                    </div>
                )}
            </div>
        )}
    </div>
);
Addon.propTypes = {
    id: PropTypes.string,
    settings: PropTypes.shape({
        enabled: PropTypes.bool,
        dirty: PropTypes.bool
    }),
    manifest: PropTypes.shape({
        name: PropTypes.string,
        description: PropTypes.string,
        credits: PropTypes.arrayOf(PropTypes.shape({})),
        info: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string
        })),
        settings: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string
        })),
        presets: PropTypes.arrayOf(PropTypes.shape({})),
        tags: PropTypes.arrayOf(PropTypes.string),
        noCompiler: PropTypes.bool
    }),
    extended: PropTypes.bool,
    ...translationPropTypes
};

const Dirty = ({onReloadNow, settingsTranslations}) => (
    <div className={styles.dirtyOuter}>
        <div className={styles.dirtyInner}>
            {settingsTranslations.dirty}
            {onReloadNow && (
                <button
                    className={classNames(styles.button, styles.dirtyButton)}
                    onClick={onReloadNow}
                >
                    {settingsTranslations.dirtyButton}
                </button>
            )}
        </div>
    </div>
);
Dirty.propTypes = {
    onReloadNow: PropTypes.func,
    ...settingsTranslationsPropTypes
};

const UnsupportedAddons = ({addons: addonList, addonTranslations, settingsTranslations}) => (
    <div className={styles.unsupportedContainer}>
        <span className={styles.unsupportedText}>
            {settingsTranslations.unsupported}
        </span>
        {addonList.map(({id, manifest}, index) => (
            <span
                key={id}
                className={styles.unsupportedAddon}
            >
                {addonTranslations[`${id}/@name`] || manifest.name}
                {index !== addonList.length - 1 && (
                    ', '
                )}
            </span>
        ))}
    </div>
);
UnsupportedAddons.propTypes = {
    addons: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        manifest: PropTypes.shape({
            name: PropTypes.string
        })
    })),
    ...translationPropTypes
};

const InternalAddonList = ({addons, extended, addonTranslations, settingsTranslations}) => (
    // Plugin page card grid (ui-rewrite-plan §1.3, Codex morphology): the
    // addon entries lay out as two-column cards; each Addon keeps its own
    // enable switch and expandable settings region unchanged.
    <div className={styles.addonGrid}>
        {addons.map(({id, manifest, state}) => (
            <Addon
                key={id}
                id={id}
                settings={state}
                manifest={manifest}
                extended={extended}
                addonTranslations={addonTranslations}
                settingsTranslations={settingsTranslations}
            />
        ))}
    </div>
);
InternalAddonList.propTypes = {
    addons: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        state: PropTypes.shape({}).isRequired,
        manifest: PropTypes.shape({}).isRequired
    })).isRequired,
    extended: PropTypes.bool.isRequired,
    ...translationPropTypes
};

const addonToSearchItem = ({id, manifest}, addonTranslations, settingsTranslations) => {
    const texts = new Set();
    const addText = (score, text) => {
        if (text) {
            texts.add({
                score,
                text
            });
        }
    };
    addText(1, id);
    addText(1, manifest.name);
    addText(1, addonTranslations[`${id}/@name`]);
    addText(0.5, manifest.description);
    addText(0.5, addonTranslations[`${id}/@description`]);
    if (manifest.settings) {
        for (const setting of manifest.settings) {
            addText(0.25, setting.name);
            addText(0.25, addonTranslations[`${id}/@settings-name-${setting.id}`]);
        }
    }
    if (manifest.presets) {
        for (const preset of manifest.presets) {
            addText(0.1, preset.name);
            addText(0.1, addonTranslations[`${id}/@preset-name-${preset.id}`]);
            addText(0.1, preset.description);
            addText(0.1, addonTranslations[`${id}/@preset-description-${preset.id}`]);
        }
    }
    for (const tag of manifest.tags) {
        const key = `tags.${tag}`;
        if (settingsTranslations[key]) {
            addText(0.25, settingsTranslations[key]);
        }
    }
    if (manifest.info) {
        for (const info of manifest.info) {
            addText(0.25, info.text);
            addText(0.25, addonTranslations[`${id}/@info-${info.id}`]);
        }
    }
    return texts;
};

class AddonList extends React.Component {
    constructor (props) {
        super(props);
        this.createSearch(props);
    }
    createSearch (props) {
        this.searchLocale = props.locale;
        this.search = new Search(props.addons.map(addon => (
            addonToSearchItem(addon, props.addonTranslations, props.settingsTranslations)
        )));
    }
    render () {
        if (this.searchLocale !== this.props.locale) {
            this.createSearch(this.props);
        }
        const statusFilter = this.props.statusFilter || 'all';
        const applyStatusFilter = addons => (statusFilter === 'all' ? addons :
            addons.filter(({state}) => state && (statusFilter === 'enabled' ? state.enabled : !state.enabled)));
        const renderGrid = (addons, heading) => (addons.length === 0 ? (
            <div className={styles.noResults}>
                {this.props.settingsTranslations.noResults}
            </div>
        ) : (
            <div>
                {heading && (
                    <div className={styles.featuredHeading}>
                        {this.props.settingsTranslations.featured}
                    </div>
                )}
                <InternalAddonList
                    addons={addons}
                    extended={this.props.extended}
                    addonTranslations={this.props.addonTranslations}
                    settingsTranslations={this.props.settingsTranslations}
                />
            </div>
        ));
        if (this.props.search) {
            const addons = applyStatusFilter(this.search.search(this.props.search)
                .map(({index}) => this.props.addons[index]));
            return renderGrid(addons, false);
        }
        const groupFilter = this.props.groupFilter || 'all';
        if (groupFilter !== 'all') {
            const group = this.props.groups[groupFilter];
            const addons = group ?
                applyStatusFilter(group.addons.map(index => this.props.addons[index])) : [];
            return renderGrid(addons, false);
        }
        // Default landing view: one flat Featured grid (new, then others,
        // dangerous last) instead of collapsed group accordions.
        const ordered = [...this.props.groups.new.addons, ...this.props.groups.others.addons,
            ...this.props.groups.danger.addons].map(index => this.props.addons[index]);
        return renderGrid(applyStatusFilter(ordered), statusFilter === 'all');
    }
}
AddonList.propTypes = {
    addons: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        state: PropTypes.shape({}).isRequired,
        manifest: PropTypes.shape({}).isRequired
    })).isRequired,
    search: PropTypes.string.isRequired,
    extended: PropTypes.bool.isRequired,
    locale: PropTypes.string.isRequired,
    groups: PropTypes.objectOf(PropTypes.shape({
        addons: PropTypes.arrayOf(PropTypes.number).isRequired
    })).isRequired,
    groupFilter: PropTypes.string,
    statusFilter: PropTypes.string,
    ...translationPropTypes
};

class AddonSettingsComponent extends React.Component {
    constructor (props) {
        super(props);
        this.handleSettingStoreChanged = this.handleSettingStoreChanged.bind(this);
        this.handleChangeChannelMessage = this.handleChangeChannelMessage.bind(this);
        this.handleReloadNow = this.handleReloadNow.bind(this);
        this.handleResetAll = this.handleResetAll.bind(this);
        this.handleExport = this.handleExport.bind(this);
        this.handleImport = this.handleImport.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleSearch = this.handleSearch.bind(this);
        this.handleGroupFilter = this.handleGroupFilter.bind(this);
        this.handleStatusFilter = this.handleStatusFilter.bind(this);
        this.handleFeaturedEnable = this.handleFeaturedEnable.bind(this);
        this.handleClickSearchButton = this.handleClickSearchButton.bind(this);
        this.handleClickVersion = this.handleClickVersion.bind(this);
        this.searchRef = this.searchRef.bind(this);
        this.searchBar = null;
        this.settingsChangeTimeout = null;
        this.removeChangeListener = null;
        this.unmounted = false;
        this.lastReportedDirty = null;
        this.lastDirtyCallback = null;
        this.state = {
            loading: false,
            dirty: false,
            search: getInitialSearch(props, getAddonTranslations(props.locale)),
            lastInitialAddonId: props.initialAddonId,
            groupFilter: 'all',
            statusFilter: 'all',
            featuredIndex: 0,
            extended: false,
            ...this.readFullAddonState()
        };
    }
    static getDerivedStateFromProps (props, state) {
        if (!props.embedded || props.initialAddonId === state.lastInitialAddonId) {
            return null;
        }
        return {
            lastInitialAddonId: props.initialAddonId,
            search: getInitialSearch(props, getAddonTranslations(props.locale))
        };
    }
    componentDidMount () {
        SettingsStore.addEventListener('setting-changed', this.handleSettingStoreChanged);
        this.removeChangeListener = Channels.addChangeListener(this.handleChangeChannelMessage);
        if (!this.props.embedded) {
            document.body.addEventListener('keydown', this.handleKeyDown);
        }
        this.reportDirtyChange(this.state.dirty);
    }
    componentDidUpdate (prevProps, prevState) {
        if (prevProps.embedded !== this.props.embedded) {
            if (this.props.embedded) {
                document.body.removeEventListener('keydown', this.handleKeyDown);
            } else {
                document.body.addEventListener('keydown', this.handleKeyDown);
            }
        }
        if (prevState.dirty !== this.state.dirty || prevProps.onDirtyChange !== this.props.onDirtyChange) {
            this.reportDirtyChange(this.state.dirty);
        }
        if (!this.props.embedded && this.state.search !== prevState.search) {
            clearHash();
        }
    }
    componentWillUnmount () {
        this.unmounted = true;
        SettingsStore.removeEventListener('setting-changed', this.handleSettingStoreChanged);
        if (this.removeChangeListener) {
            this.removeChangeListener();
            this.removeChangeListener = null;
        }
        if (!this.props.embedded) {
            document.body.removeEventListener('keydown', this.handleKeyDown);
        }
        if (this.settingsChangeTimeout) {
            clearTimeout(this.settingsChangeTimeout);
            this.settingsChangeTimeout = null;
        }
        if (this.lastReportedDirty) {
            this.reportDirtyChange(false);
        }
    }
    reportDirtyChange (dirty, force = false) {
        const callback = this.props.onDirtyChange;
        if (!force && dirty === this.lastReportedDirty && callback === this.lastDirtyCallback) {
            return;
        }
        this.lastReportedDirty = dirty;
        this.lastDirtyCallback = callback;
        if (callback) {
            callback(dirty);
        }
    }
    handleChangeChannelMessage () {
        SettingsStore.readLocalStorage();
        if (!this.unmounted) {
            this.setState(this.readFullAddonState());
        }
    }
    readFullAddonState () {
        const result = {};
        for (const [id, manifest] of Object.entries(supportedAddons)) {
            const enabled = SettingsStore.getAddonEnabled(id);
            const addonState = {
                enabled: enabled,
                dirty: false
            };
            if (manifest.settings) {
                for (const setting of manifest.settings) {
                    addonState[setting.id] = SettingsStore.getAddonSetting(id, setting.id);
                }
            }
            result[id] = addonState;
        }
        return result;
    }
    handleSettingStoreChanged (e) {
        const {addonId, settingId, value} = e.detail;
        // If channels are unavailable, every change requires reload.
        const reloadRequired = e.detail.reloadRequired || !Channels.changeChannel;
        this.setState(state => {
            const newState = {
                [addonId]: {
                    ...state[addonId],
                    [settingId]: value,
                    dirty: true
                }
            };
            if (reloadRequired) {
                newState.dirty = true;
            }
            return newState;
        });
        if (!reloadRequired) {
            this.scheduleSettingsChange();
        }
    }
    scheduleSettingsChange () {
        if (this.settingsChangeTimeout) {
            clearTimeout(this.settingsChangeTimeout);
        }
        this.settingsChangeTimeout = setTimeout(() => {
            this.settingsChangeTimeout = null;
            Channels.postChange({
                version: upstreamMeta.commit,
                store: SettingsStore.store
            });
        }, 100);
    }
    async handleReloadNow () {
        let shouldReload = false;
        if (this.props.onReloadRequest) {
            try {
                shouldReload = await this.props.onReloadRequest();
            } catch (e) {
                console.error(e);
                return;
            }
        } else {
            // Standalone pages reload directly. Embedded pages must provide an authorization callback.
            shouldReload = !this.props.embedded && Boolean(Channels.reloadChannel);
        }
        if (!shouldReload || this.unmounted) {
            return;
        }
        Channels.postReload();
        this.setState(state => {
            const newState = {dirty: false};
            for (const addonId of Object.keys(supportedAddons)) {
                if (state[addonId] && state[addonId].dirty) {
                    newState[addonId] = {
                        ...state[addonId],
                        dirty: false
                    };
                }
            }
            return newState;
        });
    }
    handleResetAll () {
        const settingsTranslations = getSettingsTranslations(this.props.locale);
        if (confirm(settingsTranslations.confirmResetAll)) {
            SettingsStore.resetAllAddons();
            this.setState({
                search: ''
            });
        }
    }
    handleExport () {
        const exportedData = SettingsStore.export({
            theme: this.props.theme
        });
        this.props.onExportSettings(exportedData);
    }
    handleImport () {
        const fileSelector = document.createElement('input');
        fileSelector.type = 'file';
        fileSelector.accept = '.json';
        document.body.appendChild(fileSelector);
        fileSelector.click();
        document.body.removeChild(fileSelector);
        fileSelector.addEventListener('change', async () => {
            const file = fileSelector.files[0];
            if (!file) {
                return;
            }
            try {
                const text = await file.text();
                const data = JSON.parse(text);
                SettingsStore.import(data);
                this.setState({
                    search: ''
                });
            } catch (e) {
                console.error(e);
                alert(e);
            }
        });
    }
    handleSearch (e) {
        const value = e.target.value;
        this.setState({
            search: value
        });
    }
    handleGroupFilter (e) {
        this.setState({
            groupFilter: e.target.value
        });
    }
    handleStatusFilter (e) {
        this.setState({
            statusFilter: e.target.value
        });
    }
    handleFeaturedEnable (id) {
        // Same path as the card switch: the store change event refreshes
        // state (and marks the session dirty for reload) exactly once.
        SettingsStore.setAddonEnabled(id, true);
    }
    handleClickSearchButton () {
        this.setState({
            search: ''
        });
        this.searchBar.focus();
    }
    handleClickVersion () {
        this.setState({
            extended: !this.state.extended
        });
    }
    searchRef (searchBar) {
        this.searchBar = searchBar;

        // Standalone pages focus search on entry; embedded pages must not steal editor focus.
        if (!this.props.embedded && searchBar && this.state.search === '') {
            searchBar.focus();
        }
    }
    handleKeyDown (e) {
        const key = e.key;
        if (key.length === 1 && key !== ' ' && e.target === document.body && !(e.ctrlKey || e.metaKey || e.altKey)) {
            this.searchBar.focus();
        }
        // Only preventDefault() if the search bar isn't already focused so
        // that we don't break the browser's builtin ctrl+f
        if (key === 'f' && (e.ctrlKey || e.metaKey) && document.activeElement !== this.searchBar) {
            this.searchBar.focus();
            e.preventDefault();
        }
    }
    render () {
        const settingsTranslations = getSettingsTranslations(this.props.locale);
        const addonTranslations = getAddonTranslations(this.props.locale);
        const groupedAddons = groupAddons(settingsTranslations);
        const canReload = Boolean(this.props.onReloadRequest || (!this.props.embedded && Channels.reloadChannel));
        const addonState = Object.entries(supportedAddons).map(([id, manifest]) => ({
            id,
            manifest,
            state: this.state[id]
        }));
        const unsupported = Object.entries(unsupportedAddons).map(([id, manifest]) => ({
            id,
            manifest
        }));
        // Featured hero (Codex plugin-page morphology): the first
        // recommended addon gets the wide banner slot. Hidden while
        // searching/filtering so results stay uncluttered.
        const featuredAddons = Object.entries(supportedAddons)
            .filter(([, manifest]) => manifest.tags && manifest.tags.includes('recommended') &&
                !manifest.tags.includes('danger'));
        const featuredEntry = featuredAddons.length ?
            featuredAddons[this.state.featuredIndex % featuredAddons.length] : null;
        const featuredEnabled = featuredEntry && this.state[featuredEntry[0]] &&
            this.state[featuredEntry[0]].enabled;
        const featuredName = featuredEntry ?
            (addonTranslations[`${featuredEntry[0]}/@name`] || featuredEntry[1].name) : '';
        const featuredDesc = featuredEntry ?
            (addonTranslations[`${featuredEntry[0]}/@description`] || featuredEntry[1].description) : '';
        return (
            <div className={styles.container}>
                <div className={styles.pageHead}>
                    <h1 className={styles.pageTitle}>
                        {settingsTranslations.pageHeading.replace('{APP_NAME}', APP_NAME)}
                    </h1>
                    <p className={styles.pageSub}>
                        {settingsTranslations.pageSubheading}
                    </p>
                </div>
                <div className={styles.header}>
                    <div className={styles.section}>
                        <div className={styles.searchContainer}>
                            <input
                                className={styles.searchInput}
                                value={this.state.search}
                                onChange={this.handleSearch}
                                placeholder={settingsTranslations.searchPlugins}
                                aria-label={settingsTranslations.searchPlugins}
                                ref={this.searchRef}
                                spellCheck="false"
                            />
                            <div
                                className={styles.searchButton}
                                onClick={this.handleClickSearchButton}
                            />
                        </div>
                        <select
                            className={styles.groupFilter}
                            value={this.state.groupFilter}
                            aria-label={settingsTranslations.filter}
                            onChange={this.handleGroupFilter}
                        >
                            <option value="all">
                                {settingsTranslations.filterAll}
                            </option>
                            {Object.entries(groupedAddons).map(([id, group]) => (
                                <option
                                    key={id}
                                    value={id}
                                >
                                    {group.label.replace('{number}', group.addons.length)}
                                </option>
                            ))}
                        </select>
                        <select
                            className={styles.groupFilter}
                            value={this.state.statusFilter}
                            aria-label={settingsTranslations.statusFilter}
                            onChange={this.handleStatusFilter}
                        >
                            <option value="all">
                                {settingsTranslations.filterAll}
                            </option>
                            <option value="enabled">
                                {settingsTranslations.statusEnabled}
                            </option>
                            <option value="disabled">
                                {settingsTranslations.statusDisabled}
                            </option>
                        </select>
                        <a
                            href="https://scratch.mit.edu/users/GarboMuffin/#comments"
                            target="_blank"
                            rel="noreferrer"
                            className={styles.feedbackButtonOuter}
                        >
                            <span className={styles.feedbackButtonInner}>
                                {settingsTranslations.addonFeedback}
                            </span>
                        </a>
                    </div>
                    {this.state.dirty && (
                        <Dirty
                            onReloadNow={canReload ? this.handleReloadNow : null}
                            settingsTranslations={settingsTranslations}
                        />
                    )}
                </div>
                <div className={styles.addons}>
                    {!this.state.loading && (
                        <div className={styles.section}>
                            {featuredEntry && !this.state.search && this.state.groupFilter === 'all' &&
                            this.state.statusFilter === 'all' && (
                                <div className={styles.featuredHero}>
                                    <div className={styles.featuredCapsule}>
                                        <img
                                            className={styles.featuredCapsuleIcon}
                                            src={featuredEntry[1].tags.includes('theme') ? brushImage : extensionImage}
                                            draggable={false}
                                            alt=""
                                        />
                                        <span className={styles.featuredCapsuleText}>
                                            {`${featuredName}——${featuredDesc}`}
                                        </span>
                                    </div>
                                    <button
                                        className={styles.featuredButton}
                                        disabled={featuredEnabled}
                                        onClick={() => this.handleFeaturedEnable(featuredEntry[0])}
                                    >
                                        {featuredEnabled ?
                                            settingsTranslations.featuredEnabled :
                                            settingsTranslations.featuredEnable}
                                    </button>
                                    {featuredAddons.length > 1 && (
                                        <div className={styles.featuredDots}>
                                            {featuredAddons.map(([id], index) => (
                                                <button
                                                    key={id}
                                                    className={classNames(styles.featuredDot, {
                                                        [styles.featuredDotSelected]:
                                                            index === this.state.featuredIndex % featuredAddons.length
                                                    })}
                                                    aria-label={addonTranslations[`${id}/@name`] ||
                                                        supportedAddons[id].name}
                                                    onClick={() => this.setState({featuredIndex: index})}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                            <AddonList
                                addons={addonState}
                                search={this.state.search}
                                extended={this.state.extended}
                                locale={this.props.locale}
                                groups={groupedAddons}
                                addonTranslations={addonTranslations}
                                settingsTranslations={settingsTranslations}
                                groupFilter={this.state.groupFilter}
                                statusFilter={this.state.statusFilter}
                            />
                            <div className={styles.footerButtons}>
                                <button
                                    className={classNames(styles.button, styles.resetAllButton)}
                                    onClick={this.handleResetAll}
                                >
                                    {settingsTranslations.resetAll}
                                </button>
                                <button
                                    className={classNames(styles.button, styles.exportButton)}
                                    onClick={this.handleExport}
                                >
                                    {settingsTranslations.export}
                                </button>
                                <button
                                    className={classNames(styles.button, styles.importButton)}
                                    onClick={this.handleImport}
                                >
                                    {settingsTranslations.import}
                                </button>
                            </div>
                            <footer className={styles.footer}>
                                {unsupported.length ? (
                                    <UnsupportedAddons
                                        addons={unsupported}
                                        addonTranslations={addonTranslations}
                                        settingsTranslations={settingsTranslations}
                                    />
                                ) : null}
                                <span
                                    className={styles.version}
                                    onClick={this.handleClickVersion}
                                >
                                    {this.state.extended ?
                                        // Don't bother translating, pretty much no one will ever see this.
                                        // eslint-disable-next-line max-len
                                        `You have enabled debug mode. (Addons version ${upstreamMeta.commit})` :
                                        `Addons version ${upstreamMeta.commit}`}
                                </span>
                            </footer>
                        </div>
                    )}
                </div>
            </div>
        );
    }
}
AddonSettingsComponent.propTypes = {
    locale: PropTypes.string.isRequired,
    theme: PropTypes.shape({
        isDark: PropTypes.func.isRequired
    }).isRequired,
    embedded: PropTypes.bool,
    initialAddonId: PropTypes.string,
    onExportSettings: PropTypes.func.isRequired,
    onReloadRequest: PropTypes.func,
    onDirtyChange: PropTypes.func
};

AddonSettingsComponent.defaultProps = {
    embedded: false,
    initialAddonId: '',
    onReloadRequest: null,
    onDirtyChange: null
};

export default AddonSettingsComponent;
