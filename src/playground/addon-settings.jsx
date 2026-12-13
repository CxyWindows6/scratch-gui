/**
 * Copyright (C) 2021 Thomas Weber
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
import downloadBlob from '../lib/download-blob.js';
import Settings, {getSettingsTranslations} from '../addons/settings/settings.jsx';
import messagesByLocale from '../addons/generated/l10n-settings-entries';
import {detectLocale} from '../lib/detect-locale';
import {detectTheme} from '../lib/themes/themePersistance.js';
import {applyGuiColors} from '../lib/themes/guiHelpers.js';
import {APP_NAME} from '../lib/brand.js';
import render from './app-target';
import '../lib/normalize.css';

const locale = detectLocale(['en', ...Object.keys(messagesByLocale)]);
const theme = detectTheme();
const settingsTranslations = getSettingsTranslations(locale);

document.documentElement.lang = locale;
document.title = `${settingsTranslations.title} - ${APP_NAME}`;
// Page boot: the theme is read from storage, so an accent here is not a fresh
// user action. See applyGuiColors().
applyGuiColors(theme);

// These document-level defaults belong only to the standalone page. The shared
// Settings component is also embedded in the editor, where it must not restyle
// or otherwise take over the host document.
document.documentElement.style.height = '100%';
document.body.style.height = '100%';
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.style.backgroundColor = 'var(--page-background)';
document.body.style.color = 'var(--page-foreground)';
document.body.style.fontFamily = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const appTarget = document.getElementById('app');
if (appTarget) {
    appTarget.style.height = '100%';
}

const onExportSettings = settings => {
    const blob = new Blob([JSON.stringify(settings)]);
    downloadBlob('turbowarp-addon-settings.json', blob);
};

render((
    <Settings
        locale={locale}
        theme={theme}
        embedded={false}
        initialAddonId={location.hash.substring(1)}
        onExportSettings={onExportSettings}
    />
));
