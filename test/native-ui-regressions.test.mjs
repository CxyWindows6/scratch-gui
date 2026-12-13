import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {transformSync} from '@babel/core';
import presetEnv from '@babel/preset-env';
import presetReact from '@babel/preset-react';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const themeDirectory = path.join(root, 'src/lib/themes');
const menuDirectory = path.join(root, 'src/components/menu-bar');
const compiled = new Map();

class MemoryStorage {
    constructor (values = {}) {
        this.values = new Map(Object.entries(values));
        this.operations = [];
    }
    getItem (key) {
        return this.values.get(key) ?? null;
    }
    setItem (key, value) {
        this.operations.push(['set', key]);
        this.values.set(key, String(value));
    }
    removeItem (key) {
        this.operations.push(['remove', key]);
        this.values.delete(key);
    }
}

// Compile only the modules under test. App containers, Redux, translations and
// assets are boundaries, not an excuse to import the VM, paint editor or tslib.
// Disabling Babel config also prevents react-intl's extraction plugin writing files.
const createHarness = ({storage = new MemoryStorage(), dark = false, contrast = false, document = {}} = {}) => {
    const context = vm.createContext({
        console,
        document,
        localStorage: storage,
        window: {matchMedia: query => ({matches: query.includes('prefers-contrast') ? contrast : dark})}
    });
    const cache = new Map();
    const stubs = new Map([
        ['react-intl', {
            defineMessages: messages => messages,
            FormattedMessage: props => props.defaultMessage,
            injectIntl: Component => Component,
            intlShape: require('prop-types').object
        }],
        ['react-redux', {connect: () => Component => Component}],
        [path.join(root, 'src/components/button/button.jsx'), 'button'],
        [path.join(root, 'src/containers/menu.jsx'), 'ul'],
        [path.join(root, 'src/components/menu/menu.jsx'), {MenuItem: 'li', Submenu: 'ul'}],
        [path.join(root, 'src/reducers/menus.js'), {}],
        [path.join(root, 'src/reducers/theme.js'), {}]
    ]);
    const allowedPackages = new Set(['react', 'prop-types', 'classnames', 'lodash.bindall', 'lodash.defaultsdeep']);
    const allowedFiles = new Set([
        path.join(root, 'src/lib/tw-color-utils.js'),
        path.join(menuDirectory, 'menu-bar-menu.jsx')
    ]);
    const load = filename => {
        if (stubs.has(filename)) return stubs.get(filename);
        if (cache.has(filename)) return cache.get(filename).exports;
        assert.ok(filename.startsWith(`${themeDirectory}${path.sep}`) || allowedFiles.has(filename),
            `Unexpected app dependency in isolated test: ${filename}`);
        if (!compiled.has(filename)) {
            compiled.set(filename, transformSync(readFileSync(filename, 'utf8'), {
                filename,
                babelrc: false,
                configFile: false,
                presets: [[presetEnv, {targets: {node: 'current'}, modules: 'commonjs'}], presetReact]
            }).code);
        }
        const module = {exports: {}};
        cache.set(filename, module);
        const localRequire = specifier => {
            if (stubs.has(specifier)) return stubs.get(specifier);
            if (/\.css$/.test(specifier)) return {};
            if (/\.(svg|png)$/.test(specifier)) return specifier;
            if (!specifier.startsWith('.')) {
                assert.ok(allowedPackages.has(specifier), `Unexpected package dependency: ${specifier}`);
                return require(specifier);
            }
            return load(require.resolve(path.resolve(path.dirname(filename), specifier)));
        };
        const evaluate = new vm.Script(`(function (require, module, exports) {\n${compiled.get(filename)}\n})`, {filename})
            .runInContext(context);
        evaluate(localRequire, module, module.exports);
        return module.exports;
    };
    return {
        storage,
        document,
        themes: load(path.join(themeDirectory, 'index.js')),
        persistence: () => load(path.join(themeDirectory, 'themePersistance.js')),
        menu: name => load(path.join(menuDirectory, name))
    };
};

const settings = theme => ({
    accent: theme.accent,
    gui: theme.gui,
    blocks: theme.blocks,
    customAccent: theme.customAccent
});

test('Theme normalizes optional-hash short/full hex and rejects invalid colours', () => {
    const {themes: {Theme, normalizeAccentColor, DEFAULT_CUSTOM_ACCENT_COLOR}} = createHarness();
    for (const [input, expected] of [
        ['#AbC', '#aabbcc'], [' ABC ', '#aabbcc'], ['123456', '#123456'], [' #Ab12Cd ', '#ab12cd']
    ]) {
        assert.equal(normalizeAccentColor(input), expected, String(input));
    }
    for (const input of [null, undefined, 123456, {}, '', '#12', '#12345', '#1234567', '#ggg', 'red', '#abcd']) {
        assert.equal(normalizeAccentColor(input), '', String(input));
    }
    const fallback = new Theme('invalid', 'invalid', 'invalid', 'invalid');
    assert.deepEqual(settings(fallback), {...settings(Theme.lumen), customAccent: DEFAULT_CUSTOM_ACCENT_COLOR});
    assert.equal(fallback.set('customAccent', 'invalid'), fallback);
    assert.throws(() => fallback.set('unknown', 'anything'), /Unknown theme property/);
});

test('all three GUI themes keep independent blocks and ignore deprecated accent overrides', () => {
    const {themes: {Theme, ACCENT_BLUE, ACCENT_CUSTOM, ACCENT_ORANGE}} = createHarness();
    const guiBackgrounds = new Set();
    for (const gui of ['lumen', 'onyx', 'hearth']) {
        for (const blocks of ['three', 'dark', 'high-contrast', 'custom']) {
            const original = new Theme(ACCENT_BLUE, gui, blocks, '#123456');
            const custom = original.set('customAccent', ' #AbC ');
            assert.notEqual(custom, original);
            assert.deepEqual(settings(original), {accent: ACCENT_BLUE, gui, blocks, customAccent: '#123456'});
            assert.deepEqual(settings(custom), {accent: ACCENT_CUSTOM, gui, blocks, customAccent: '#aabbcc'});
            assert.deepEqual(custom.getGuiColors(), original.getGuiColors(),
                'deprecated custom accent must not override GUI tokens');
            assert.deepEqual(custom.getBlockColors(), original.getBlockColors(),
                'deprecated custom accent must not override block tokens');
            assert.equal(custom.isDark(), gui !== 'lumen');
            assert.equal(custom.getGuiColors()['color-scheme'], gui === 'lumen' ? 'light' : 'dark');
            guiBackgrounds.add(custom.getGuiColors()['ui-primary']);

            const alternateGui = gui === 'lumen' ? 'onyx' : 'lumen';
            assert.deepEqual(settings(custom.set('gui', alternateGui)), {...settings(custom), gui: alternateGui});
            const alternateBlocks = blocks === 'three' ? 'high-contrast' : 'three';
            assert.deepEqual(settings(custom.set('blocks', alternateBlocks)), {...settings(custom), blocks: alternateBlocks});
            const preset = custom.set('accent', ACCENT_ORANGE);
            assert.deepEqual(settings(preset), {...settings(custom), accent: ACCENT_ORANGE});
            assert.deepEqual(preset.getGuiColors(), custom.getGuiColors());
            assert.deepEqual(preset.getBlockColors(), custom.getBlockColors());
        }
    }
    assert.equal(guiBackgrounds.size, 2, 'light and dark surface ramps remain distinct; A/B are distinguished by accent');
});

test('theme persistence round-trips GUI, blocks and auto without deprecated accent fields', () => {
    const harness = createHarness();
    const {Theme, ACCENT_CUSTOM, GUI_AUTO} = harness.themes;
    const {persistTheme, detectTheme, detectGuiTheme} = harness.persistence();
    for (const gui of ['lumen', 'onyx', 'hearth']) {
        const theme = new Theme(ACCENT_CUSTOM, gui, 'high-contrast', '#AbC');
        persistTheme(theme);
        assert.deepEqual(JSON.parse(harness.storage.getItem('tw:theme')), {
            gui, blocks: 'high-contrast'
        });
        const detected = detectTheme();
        assert.equal(detected.gui, gui);
        assert.equal(detected.blocks, 'high-contrast');
        assert.equal(detected.accent, Theme[gui].accent);
        assert.equal(detected.customAccent, harness.themes.DEFAULT_CUSTOM_ACCENT_COLOR);
    }
    persistTheme(Theme.onyx, GUI_AUTO);
    assert.deepEqual(JSON.parse(harness.storage.getItem('tw:theme')), {gui: GUI_AUTO, blocks: 'three'});
    assert.equal(detectGuiTheme(), GUI_AUTO);
    assert.equal(detectTheme().gui, 'lumen');
});

test('runtime-only custom blocks are neither persisted nor restored over system block preferences', () => {
    const harness = createHarness({contrast: true});
    const {Theme, ACCENT_CUSTOM} = harness.themes;
    const {persistTheme, detectTheme} = harness.persistence();
    persistTheme(new Theme(ACCENT_CUSTOM, 'onyx', 'custom', '#123456'));
    assert.equal(Object.hasOwn(JSON.parse(harness.storage.getItem('tw:theme')), 'blocks'), false);
    assert.equal(detectTheme().gui, 'onyx');
    harness.storage.setItem('tw:theme', JSON.stringify({gui: 'ember', blocks: 'custom'}));
    assert.equal(detectTheme().gui, 'hearth');
    assert.equal(detectTheme().blocks, 'high-contrast');
    harness.storage.setItem('tw:theme', JSON.stringify({gui: 'midnight'}));
    assert.equal(detectTheme().gui, 'onyx');
    harness.storage.setItem('tw:theme', 'dark');
    assert.equal(detectTheme().gui, 'onyx');
});

test('legacy string preferences and malformed storage safely fall back to system preferences', () => {
    const harness = createHarness({dark: true, contrast: true});
    const {detectTheme} = harness.persistence();
    for (const [stored, expected] of [['light', 'lumen'], ['dark', 'onyx'], ['midnight', 'onyx'], ['ember', 'hearth'], ['lumen', 'lumen'], ['onyx', 'onyx'], ['hearth', 'hearth']]) {
        harness.storage.setItem('tw:theme', stored);
        assert.equal(detectTheme().gui, expected);
        assert.equal(detectTheme().blocks, 'high-contrast');
    }
    for (const stored of ['not json', 'null', '[]', '42']) {
        harness.storage.setItem('tw:theme', stored);
        assert.deepEqual(settings(detectTheme()), {
            accent: harness.themes.Theme.onyx.accent, gui: 'onyx', blocks: 'high-contrast',
            customAccent: harness.themes.DEFAULT_CUSTOM_ACCENT_COLOR
        });
    }
});

test('legacy custom colour migrates once, saving sanitized replacement before removing old keys', () => {
    const storage = new MemoryStorage({
        'tw:theme': JSON.stringify({gui: 'midnight', blocks: 'dark'}),
        'surge:mdui-theme': 'dark',
        'surge:mdui-palette': 'custom',
        'surge:mdui-custom-color': ' #AbC '
    });
    const harness = createHarness({storage});
    const {detectTheme} = harness.persistence();
    const migrated = detectTheme();
    assert.deepEqual(settings(migrated), {
        accent: 'blue', gui: 'onyx', blocks: 'dark', customAccent: harness.themes.DEFAULT_CUSTOM_ACCENT_COLOR
    });
    assert.deepEqual(JSON.parse(storage.getItem('tw:theme')), {gui: 'onyx', blocks: 'dark'});
    assert.deepEqual(storage.operations, [
        ['set', 'tw:theme'],
        ['remove', 'surge:mdui-theme'],
        ['remove', 'surge:mdui-palette'],
        ['remove', 'surge:mdui-custom-color']
    ]);
    for (const key of ['surge:mdui-theme', 'surge:mdui-palette', 'surge:mdui-custom-color']) {
        assert.equal(storage.getItem(key), null);
    }
    assert.deepEqual(settings(detectTheme()), settings(migrated));
    assert.equal(storage.operations.length, 4, 'already-migrated preferences should not be written again');
});

test('legacy built-in and named custom palettes migrate to the current theme preset', () => {
    for (const palette of ['orange', 'lagoon', 'fern']) {
        const harness = createHarness({storage: new MemoryStorage({
            'tw:theme': JSON.stringify({gui: 'ember', blocks: 'high-contrast', customAccent: '#123456'}),
            'surge:mdui-palette': palette
        })});
        assert.deepEqual(settings(harness.persistence().detectTheme()), {
            accent: 'orange', gui: 'hearth', blocks: 'high-contrast',
            customAccent: harness.themes.DEFAULT_CUSTOM_ACCENT_COLOR
        });
        assert.deepEqual(JSON.parse(harness.storage.getItem('tw:theme')), {
            gui: 'hearth', blocks: 'high-contrast'
        });
    }
});

test('failed migration writes preserve legacy data and do not prevent applying the theme preset', () => {
    const storage = new MemoryStorage({
        'surge:mdui-theme': 'dark', 'surge:mdui-palette': 'custom', 'surge:mdui-custom-color': '#123456'
    });
    storage.setItem = () => { throw new Error('quota exceeded'); };
    const harness = createHarness({storage});
    const {detectTheme, persistTheme} = harness.persistence();
    assert.deepEqual(settings(detectTheme()), {
        accent: 'blue', gui: 'onyx', blocks: 'three', customAccent: harness.themes.DEFAULT_CUSTOM_ACCENT_COLOR
    });
    assert.equal(storage.getItem('surge:mdui-custom-color'), '#123456');
    assert.deepEqual(storage.operations, [], 'legacy keys must survive until a replacement can be saved');
    assert.doesNotThrow(() => persistTheme(harness.themes.Theme.lumen));

    storage.getItem = () => { throw new Error('storage unavailable'); };
    assert.deepEqual(settings(detectTheme()), settings(harness.themes.Theme.lumen));
});

// Minimal DOM semantics used by MenuLabel: ancestor matching, descendant queries,
// focus and layout visibility. Unknown selectors fail instead of silently passing.
class Element {
    constructor (document, tag, attributes = {}, children = []) {
        this.document = document;
        this.tagName = tag.toLowerCase();
        this.attributes = attributes;
        this.disabled = Boolean(attributes.disabled);
        this.hidden = Boolean(attributes.hidden);
        this.children = [];
        children.forEach(child => this.appendChild(child));
    }
    appendChild (child) {
        child.parentElement = this;
        this.children.push(child);
        return child;
    }
    removeChild (child) {
        this.children.splice(this.children.indexOf(child), 1);
        child.parentElement = null;
    }
    matches (selector) {
        return selector.split(',').some(part => {
            const enabledOnly = part.includes(':not(:disabled)');
            const notAriaDisabled = /:not\(\[aria-disabled=["']?true["']?\]\)/.test(part);
            const simple = part.trim()
                .replace(':not(:disabled)', '')
                .replace(/:not\(\[aria-disabled=["']?true["']?\]\)/, '');
            const match = /^([a-z][\w-]*)?(?:\[([\w-]+)(?:\s*=\s*["']?([^"'\]\s]+)["']?)?\])?$/.exec(simple);
            assert.ok(match && (match[1] || match[2]), `Unsupported fixture selector: ${part}`);
            return (!enabledOnly || !this.disabled) &&
                (!notAriaDisabled || String(this.attributes['aria-disabled']) !== 'true') &&
                (!match[1] || this.tagName === match[1]) &&
                (!match[2] || (Object.hasOwn(this.attributes, match[2]) &&
                    (match[3] === undefined || String(this.attributes[match[2]]) === match[3])));
        });
    }
    closest (selector) {
        for (let element = this; element; element = element.parentElement) {
            if (element.matches(selector)) return element;
        }
        return null;
    }
    contains (target) {
        for (let element = target; element; element = element.parentElement) {
            if (element === this) return true;
        }
        return false;
    }
    querySelectorAll (selector) {
        return this.children.flatMap(child => [
            ...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)
        ]);
    }
    querySelector (selector) {
        return this.querySelectorAll(selector)[0] || null;
    }
    getClientRects () {
        for (let element = this; element; element = element.parentElement) {
            if (element.hidden) return [];
        }
        return [{}];
    }
    focus () {
        this.document.activeElement = this;
    }
}

const keyEvent = (key, target) => ({
    key, target, prevented: 0, stopped: 0,
    preventDefault () { this.prevented++; },
    stopPropagation () { this.stopped++; }
});

const dropdownFixture = (open = true) => {
    const document = {activeElement: null};
    const harness = createHarness({document});
    const {MenuLabel} = harness.menu('menu-bar-menu.jsx');
    const element = (tag, attributes = {}, ...children) => new Element(document, tag, attributes, children);
    const first = element('button');
    const nestedFirst = element('button');
    const nestedLast = element('a', {href: '#nested'});
    const nestedMenu = element('ul', {},
        element('li', {}, nestedFirst),
        element('li', {hidden: true}, element('button')),
        element('li', {}, element('button', {disabled: true})),
        element('li', {}, nestedLast));
    const submenuTrigger = element('button');
    const last = element('a', {href: '#last'});
    const menu = element('ul', {},
        element('li', {}, first),
        element('li', {}, element('button', {disabled: true})),
        element('li', {hidden: true}, element('button')),
        element('li', {}, submenuTrigger, nestedMenu),
        element('li', {}, last));
    const otherMenu = element('ul', {}, element('li', {}, element('button')));
    // The trigger is the focusable root div itself (role="button"/tabIndex=0 in
    // MenuLabel.render); Escape refocuses that root node.
    const rootElement = element('div', {}, menu, otherMenu);
    const trigger = rootElement;
    const calls = {open: 0, close: 0};
    const dropdown = new MenuLabel({open, onOpen: () => calls.open++, onClose: () => calls.close++});
    dropdown.menuEl = rootElement;
    trigger.focus();
    return {dropdown, document, calls, element, rootElement, menu, otherMenu, trigger, first, last, submenuTrigger, nestedFirst, nestedLast};
};

test('Dropdown Home/End and arrows navigate only visible enabled items in the current ul', () => {
    const fixture = dropdownFixture();
    const {dropdown, document, first, last, submenuTrigger, nestedFirst, nestedLast, trigger} = fixture;
    const cases = [
        [trigger, 'Home', first], [trigger, 'End', last],
        [trigger, 'ArrowDown', first], [trigger, 'ArrowUp', last],
        [first, 'ArrowDown', submenuTrigger], [submenuTrigger, 'ArrowDown', last],
        [last, 'ArrowDown', first], [first, 'ArrowUp', last],
        [last, 'Home', first], [first, 'End', last],
        [nestedLast, 'Home', nestedFirst], [nestedFirst, 'End', nestedLast],
        [nestedLast, 'ArrowDown', nestedFirst], [nestedFirst, 'ArrowUp', nestedLast]
    ];
    for (const [from, key, expected] of cases) {
        from.focus();
        // Events can originate from an icon/label inside the focused menu item.
        const target = from.appendChild(fixture.element('span'));
        const event = keyEvent(key, target);
        dropdown.handleKeyDown(event);
        assert.equal(document.activeElement, expected, `${key} must stay in the current menu level`);
        assert.equal(event.prevented, 1);
    }
    assert.deepEqual(fixture.calls, {open: 0, close: 0});
});

test('Dropdown ignores dialog and editable descendants without preventing keys, closing or moving focus', () => {
    for (const open of [false, true]) {
        const fixture = dropdownFixture(open);
        for (const [tag, attributes, nested] of [
            ['dialog', {}, true], ['div', {role: 'dialog'}, true],
            ['input', {}, false], ['textarea', {}, false], ['select', {}, false],
            ['div', {contenteditable: 'true'}, true]
        ]) {
            const protectedElement = fixture.element(tag, attributes);
            fixture.rootElement.appendChild(protectedElement);
            const target = nested ? protectedElement.appendChild(fixture.element('span')) : protectedElement;
            for (const key of ['Home', 'End', 'ArrowUp', 'ArrowDown', 'Escape']) {
                fixture.first.focus();
                const event = keyEvent(key, target);
                fixture.dropdown.handleKeyDown(event);
                assert.equal(fixture.document.activeElement, fixture.first, `${tag}: ${key}`);
                assert.equal(event.prevented, 0, `${tag}: ${key} belongs to the control/dialog`);
                assert.equal(event.stopped, 0);
            }
        }
        assert.deepEqual(fixture.calls, {open: 0, close: 0});
    }
});

test('closed Dropdown opens on Up/Down and focuses last/first only after the open update mounts its menu', () => {
    for (const [key, destination] of [['ArrowDown', 'first'], ['ArrowUp', 'last']]) {
        const fixture = dropdownFixture(false);
        const {dropdown, rootElement, menu, otherMenu, trigger, document} = fixture;
        rootElement.removeChild(menu);
        rootElement.removeChild(otherMenu);
        dropdown.handleKeyDown(keyEvent(key, trigger));
        assert.deepEqual(fixture.calls, {open: 1, close: 0});
        assert.equal(document.activeElement, trigger, 'no menu item exists until React commits open=true');
        dropdown.componentDidUpdate();
        assert.equal(document.activeElement, trigger, 'an update while still closed must not consume the requested focus');

        rootElement.appendChild(menu);
        rootElement.appendChild(otherMenu);
        dropdown.props = {...dropdown.props, open: true};
        dropdown.componentDidUpdate();
        assert.equal(document.activeElement, fixture[destination], key);
        trigger.focus();
        dropdown.componentDidUpdate();
        assert.equal(document.activeElement, trigger, 'ordinary later updates must not steal focus');
    }
});

test('Dropdown Escape outside editable controls closes and restores its trigger', () => {
    const fixture = dropdownFixture();
    fixture.nestedFirst.focus();
    const event = keyEvent('Escape', fixture.nestedFirst);
    fixture.dropdown.handleKeyDown(event);
    assert.deepEqual(fixture.calls, {open: 0, close: 1});
    assert.equal(fixture.document.activeElement, fixture.trigger);
    assert.equal(event.stopped, 1);
});

// Stage 1 layout skeleton (docs/ui-rewrite-plan.md §1.5/§1.7): the root is
// a fluid ~20% sidebar beside the right workspace; the fixed 1024px root
// budget and the editor pane's flex-shrink lock are gone, and every root
// pane can shrink (min sizes 0) instead of overflowing. The addon-facing
// class hooks frozen in §1.7 must survive the restructure unchanged.
test('Stage 1 skeleton: fluid sidebar, no 1024 root budget, frozen addon hooks', () => {
    const guiCss = readFileSync(path.join(root, 'src/components/gui/gui.css'), 'utf8');
    const guiJsx = readFileSync(path.join(root, 'src/components/gui/gui.jsx'), 'utf8');
    const unitsCss = readFileSync(path.join(root, 'src/css/units.css'), 'utf8');

    // Sidebar clamp band replaces the retired fixed 92px menu rail token.
    assert.ok(unitsCss.includes('$sidebar-min-width: 130px;'), 'sidebar min clamp token');
    assert.ok(unitsCss.includes('$sidebar-max-width: 350px;'), 'sidebar max clamp token');
    assert.equal(/^\$menu-rail-width:/m.test(unitsCss), false, 'fixed menu rail token retired');
    assert.ok(
        guiCss.includes('flex-basis: clamp($sidebar-min-width, calc(20% - 50px), $sidebar-max-width);'),
        'sidebar is a fluid ~20% allocation narrowed by 50px'
    );
    assert.ok(guiJsx.includes('styles.sidebar'), 'gui.jsx wraps MenuBar in the sidebar shell');
    assert.ok(guiJsx.includes('className={styles.menuBarPosition}'), 'menu-bar-position hook stays on MenuBar');

    // The 1024px root budget is deleted from both the stylesheet and the
    // page wrapper's former inline minimum size.
    assert.equal(/flex-basis:\s*calc\(1024px/.test(guiCss), false, 'no 1024 flex-basis budget');
    assert.equal(guiJsx.includes('minWidth: 1024'), false, 'no inline 1024 root minimum');
    assert.equal(guiJsx.includes('minHeight: 640'), false, 'no inline 640 root minimum');

    // Editor pane is fluid and shrinkable; no flex-shrink lock remains in it.
    const editorBlock = guiCss.match(/\.editor-wrapper \{([\s\S]*?)\n\}/);
    assert.ok(editorBlock, '.editor-wrapper rule exists');
    assert.ok(editorBlock[1].includes('min-width: 0;'), 'editor pane min-width 0');
    assert.ok(editorBlock[1].includes('min-height: 0;'), 'editor pane min-height 0');
    assert.equal(/flex-shrink:\s*0;/.test(editorBlock[1]), false, 'editor pane has no shrink-lock declaration');

    // Stage column: content flex basis (stage 2 makes it fluid); basis 0
    // collapsed it to a zero-width column in the first GPU screenshots.
    const stageColumn = guiCss.match(/^\.stage-and-target-wrapper \{([\s\S]*?)\n\}/m);
    assert.ok(stageColumn, '.stage-and-target-wrapper rule exists');
    assert.ok(stageColumn[1].includes('flex: 0 1 auto;'), 'stage column sizes to content, shrinkable');

    // Root panes all carry min sizes 0 so flex can shrink them.
    for (const selector of ['.page-wrapper', '.sidebar', '.body-wrapper', '.flex-wrapper',
        '.tabs', '.tab-panel', '.blocks-wrapper', '.stage-and-target-wrapper', '.target-wrapper']) {
        const block = guiCss.match(new RegExp('^' + selector.replace('.', '\\.') + ' \\{([\\s\\S]*?)\\n\\}', 'm'));
        assert.ok(block, selector + ' rule exists');
        assert.ok(block[1].includes('min-width: 0;'), selector + ' min-width 0');
        assert.ok(block[1].includes('min-height: 0;'), selector + ' min-height 0');
    }

    // Frozen addon hooks (§1.7): same class names, same elements.
    for (const hook of ['styles.pageWrapper', 'styles.bodyWrapper', 'styles.flexWrapper',
        'styles.editorWrapper', 'styles.tabList', 'styles.tabPanel', 'styles.blocksWrapper',
        'styles.extensionButtonContainer', 'styles.stageAndTargetWrapper', 'styles.targetWrapper']) {
        assert.ok(guiJsx.includes(hook), 'gui.jsx retains ' + hook);
    }
    for (const hook of ['.tab-list', '.blocks-wrapper', '.extension-button-container', '.menu-bar-position']) {
        assert.ok(guiCss.includes(hook), 'gui.css retains ' + hook);
    }

    // Pane-chain roots below gui.css (stage 1 audit A1-A4/B1): costume and
    // sound tabs share the asset-panel chain, and target-pane is the stage
    // column's lower pane root. Each must carry min sizes 0.
    const paneRoots = [
        ['src/components/asset-panel/asset-panel.css', '.wrapper'],
        ['src/components/asset-panel/asset-panel.css', '.detail-area'],
        ['src/components/asset-panel/selector.css', '.wrapper'],
        ['src/components/sound-editor/sound-editor.css', '.editor-container'],
        ['src/components/target-pane/target-pane.css', '.target-pane']
    ];
    for (const [file, selector] of paneRoots) {
        const css = readFileSync(path.join(root, file), 'utf8');
        const block = css.match(new RegExp(selector.replace('.', '\\.') + ' \\{([\\s\\S]*?)\\n\\}'));
        assert.ok(block, file + ' ' + selector + ' rule exists');
        assert.ok(block[1].includes('min-width: 0;'), file + ' ' + selector + ' min-width 0');
        assert.ok(block[1].includes('min-height: 0;'), file + ' ' + selector + ' min-height 0');
    }
});

// Stage 2 slice A (docs/ui-rewrite-plan.md §1.5 stage 2): the 88px vertical
// chapter rail becomes a horizontal capsule segmented bar on top of the right
// workspace, with the find-bar addon's search pill on the inline end. The
// sliding pill indicator (180ms, $duration-indicator) must stay rendered after
// the three li tabs so the frozen ul.children[2] hook keeps pointing at Sounds.
test('Stage 2 segmented tabs: horizontal top bar, search pill, sliding indicator', () => {
    const guiCss = readFileSync(path.join(root, 'src/components/gui/gui.css'), 'utf8');
    const guiJsx = readFileSync(path.join(root, 'src/components/gui/gui.jsx'), 'utf8');
    const unitsCss = readFileSync(path.join(root, 'src/css/units.css'), 'utf8');

    // The vertical rail token is retired; the top bar height has its own token.
    assert.equal(/^\$tab-rail-width:/m.test(unitsCss), false, 'vertical tab rail token retired');
    assert.ok(unitsCss.includes('$workspace-header-height: 3rem;'), 'workspace header height token');

    // The ul itself is the toolbar row: horizontal, full width, positioned for
    // the absolute indicator, and still carrying the frozen tab-list class.
    const tabListBlock = guiCss.match(/\.tab-list \{([\s\S]*?)\n\}/);
    assert.ok(tabListBlock, '.tab-list rule exists');
    assert.ok(tabListBlock[1].includes('position: relative;'), '.tab-list anchors the indicator');
    assert.ok(tabListBlock[1].includes('flex-direction: row;'), '.tab-list is horizontal');
    assert.ok(tabListBlock[1].includes('width: 100%;'), '.tab-list spans the workspace');
    assert.ok(tabListBlock[1].includes('height: $workspace-header-height;'), '.tab-list uses the header token');
    assert.equal(tabListBlock[1].includes('flex-direction: column;'), false, 'no vertical rail left');
    assert.equal(guiCss.includes('content: "0" counter(chapter);'), false, 'chapter numerals retired');

    // Workspace is a column: bar first, editor/stage row below.
    const tabsBlock = guiCss.match(/\.tabs \{([\s\S]*?)\n\}/);
    assert.ok(tabsBlock, '.tabs rule exists');
    assert.ok(tabsBlock[1].includes('flex-direction: column;'), '.tabs stacks bar above panes');

    // Sliding capsule: measured geometry variables + themed 180ms transition.
    const indicatorBlock = guiCss.match(/\.tab-indicator \{([\s\S]*?)\n\}/);
    assert.ok(indicatorBlock, '.tab-indicator rule exists');
    assert.ok(indicatorBlock[1].includes('position: absolute;'), 'indicator is out of flow');
    assert.ok(indicatorBlock[1].includes('var(--tab-indicator-left'), 'indicator x comes from measurement');
    assert.ok(indicatorBlock[1].includes('var(--tab-indicator-width'), 'indicator width comes from measurement');
    assert.ok(
        guiCss.includes('transition: transform $duration-indicator $ease-standard, width $duration-indicator $ease-standard;'),
        'indicator animates with the shared 180ms token'
    );
    assert.ok(guiJsx.includes('styles.tabIndicator'), 'gui.jsx renders the indicator');
    assert.ok(guiJsx.includes('id="workspace-tab-list"'), 'tab list has the stable measuring id');

    // Search pill: addon classes are global, so overrides must be :global().
    assert.ok(guiCss.includes('.tab-list :global(.sa-find-bar)'), 'find bar global override');
    assert.ok(guiCss.includes('.tab-list :global(.sa-find-input)'), 'find input pill override');
    assert.ok(guiCss.includes('justify-content: flex-end;'), 'search pill hugs the inline end');

    // Frozen addon hook invariant: the indicator span is rendered after the
    // Sounds tab markup, so ul.children[2] is still the Sounds li.
    const soundsTabIndex = guiJsx.indexOf('gui.gui.soundsTab');
    const indicatorIndex = guiJsx.indexOf('styles.tabIndicator');
    assert.ok(soundsTabIndex !== -1, 'sounds tab markup exists');
    assert.ok(indicatorIndex > soundsTabIndex, 'indicator comes after the three li tabs');

    // Tabs root now wraps the whole workspace (bar above flex-wrapper).
    const tabsOpenIndex = guiJsx.indexOf('<Tabs');
    const flexWrapperIndex = guiJsx.indexOf('styles.flexWrapper');
    assert.ok(tabsOpenIndex !== -1 && flexWrapperIndex > tabsOpenIndex,
        'flex-wrapper lives inside the react-tabs root');
    const tabListIndex = guiJsx.indexOf('styles.tabList');
    assert.ok(tabListIndex !== -1 && tabListIndex < flexWrapperIndex,
        'segmented bar precedes the editor/stage row');
});

// Stage 2 slice B (docs/ui-rewrite-plan.md §1.3/§1.8): below the window-width
// threshold the block library collapses to a 52px icon rail; the flyout opens
// as an anchored overlay above the canvas. The hysteresis band prevents
// flapping and each real fold change performs exactly one workspace resize
// (chained resizes are the historical white-bar cause).
test('Stage 2 block library fold: hysteresis, one resize per change, metrics patch', () => {
    const foldSource = readFileSync(path.join(root, 'src/lib/block-library-fold.js'), 'utf8');
    const blocksCss = readFileSync(path.join(root, 'src/components/blocks/blocks.css'), 'utf8');
    const blocksJsx = readFileSync(path.join(root, 'src/containers/blocks.jsx'), 'utf8');

    // Folded rail CSS (labels hidden, no width transition).
    assert.ok(blocksCss.includes('.folded :global(.scratchCategoryMenu)'), 'folded menu rule');
    assert.ok(/\.folded :global\(\.scratchCategoryMenu\) \{\n    width: 52px;/.test(blocksCss),
        'folded rail is 52px');
    assert.ok(blocksCss.includes('.folded :global(.scratchCategoryMenuItemLabel)'), 'label hide rule');
    const foldedMenuRule = blocksCss.match(/\.folded :global\(\.scratchCategoryMenu\) \{([\s\S]*?)\n\}/);
    assert.ok(foldedMenuRule && foldedMenuRule[1].includes('width: 52px;'), 'folded rail width');
    assert.equal(foldedMenuRule[1].includes('transition'), false, 'no width transition on fold');

    // Container wiring: patch before inject, ResizeObserver, folded prop.
    assert.ok(blocksJsx.includes('installBlockLibraryMetricsPatch(this.ScratchBlocks);'),
        'metrics patch installed before inject');
    assert.ok(blocksJsx.includes(
        'this.workspace.getMetrics = this.ScratchBlocks.WorkspaceSvg.getTopLevelWorkspaceMetrics_;'),
    'workspace uses the patched metrics function');
    assert.ok(blocksJsx.includes('new ResizeObserver'), 'threshold driven by ResizeObserver');
    assert.ok(blocksJsx.includes('blockLibraryFolded={this.state.blockLibraryFolded}'),
        'fold state reaches the blocks component');

    // Compile the pure helper module and exercise it directly.
    const compiledFold = transformSync(foldSource, {
        filename: 'block-library-fold.js',
        babelrc: false,
        configFile: false,
        presets: [[presetEnv, {targets: {node: 'current'}, modules: 'commonjs'}]]
    }).code;
    const foldModule = {exports: {}};
    vm.runInNewContext(compiledFold, {
        module: foldModule,
        exports: foldModule.exports,
        console
    });
    const {
        BLOCK_LIBRARY_FOLD_ENTER_WIDTH,
        BLOCK_LIBRARY_FOLD_EXIT_WIDTH,
        BLOCK_LIBRARY_RAIL_WIDTH,
        shouldFoldBlockLibrary,
        installBlockLibraryMetricsPatch,
        applyBlockLibraryFold
    } = foldModule.exports;

    assert.equal(BLOCK_LIBRARY_RAIL_WIDTH, 52, 'rail width constant');
    assert.ok(BLOCK_LIBRARY_FOLD_EXIT_WIDTH > BLOCK_LIBRARY_FOLD_ENTER_WIDTH, 'hysteresis band exists');
    // Unfolded: fold only strictly below the enter threshold.
    assert.equal(shouldFoldBlockLibrary(BLOCK_LIBRARY_FOLD_ENTER_WIDTH, false), false);
    assert.equal(shouldFoldBlockLibrary(BLOCK_LIBRARY_FOLD_ENTER_WIDTH - 1, false), true);
    // Folded: the band keeps the rail until the exit threshold is reached.
    assert.equal(shouldFoldBlockLibrary(BLOCK_LIBRARY_FOLD_ENTER_WIDTH, true), true);
    assert.equal(shouldFoldBlockLibrary(BLOCK_LIBRARY_FOLD_EXIT_WIDTH - 1, true), true);
    assert.equal(shouldFoldBlockLibrary(BLOCK_LIBRARY_FOLD_EXIT_WIDTH, true), false);

    // Metrics patch: folded workspaces reserve only the rail; the flyout
    // width is reclaimed for the canvas (it overlays while open).
    const WorkspaceSvg = {
        getTopLevelWorkspaceMetrics_: () => ({viewWidth: 100, absoluteLeft: 310, toolboxWidth: 310})
    };
    installBlockLibraryMetricsPatch({WorkspaceSvg});
    const patchedGetMetrics = WorkspaceSvg.getTopLevelWorkspaceMetrics_;
    assert.deepEqual(patchedGetMetrics.call({}), {viewWidth: 100, absoluteLeft: 310, toolboxWidth: 310},
        'unfolded metrics unchanged');
    const foldedMetrics = patchedGetMetrics.call({
        surgeBlockLibraryFold: {toolboxWidth: 302, railWidth: 52}
    });
    assert.equal(foldedMetrics.viewWidth, 350, 'flyout width reclaimed for the canvas');
    assert.equal(foldedMetrics.absoluteLeft, 52, 'workspace starts at the icon rail');
    assert.equal(foldedMetrics.toolboxWidth, 52, 'only the rail is reserved');
    installBlockLibraryMetricsPatch({WorkspaceSvg});
    assert.equal(WorkspaceSvg.getTopLevelWorkspaceMetrics_, patchedGetMetrics, 'patch installs once');

    // Apply: toolbox width swaps between 310 (60 + 250) and 302 (52 + 250),
    // and exactly one resize happens per real state change.
    let resizes = 0;
    const toolbox = {
        width: 310,
        getWidth () {
            return this.width;
        }
    };
    const workspace = {
        toolbox_: toolbox,
        getFlyout: () => ({getWidth: () => 250}),
        resize: () => {
            resizes += 1;
        }
    };
    assert.equal(applyBlockLibraryFold(workspace, false), false, 'already unfolded is a no-op');
    assert.equal(resizes, 0);
    assert.equal(workspace.toolbox_.width, 310);
    assert.equal(applyBlockLibraryFold(workspace, true), true, 'fold applies');
    assert.equal(workspace.toolbox_.width, 302, 'rail + flyout width in folded mode');
    assert.ok(workspace.surgeBlockLibraryFold, 'fold flag exposed to the metrics patch');
    assert.equal(resizes, 1, 'exactly one resize on fold');
    assert.equal(applyBlockLibraryFold(workspace, true), false, 'repeat fold is a no-op');
    assert.equal(resizes, 1, 'no chained resize');
    assert.equal(applyBlockLibraryFold(workspace, false), true, 'unfold applies');
    assert.equal(workspace.toolbox_.width, 310, 'expanded width restored');
    assert.equal(workspace.surgeBlockLibraryFold, null);
    assert.equal(resizes, 2, 'exactly one resize on unfold');
});

// Stage 2 slice C (docs/ui-rewrite-plan.md §1.3): the stage is a fluid 4:3
// surface sized from its measured column width; the four display modes are
// gone (fullscreen is the only stage control), the renderer backing store
// follows devicePixelRatio capped at 2x, and monitors scale with the stage.
test('Stage 2 fluid stage: measured 4:3 size, DPR-capped backing, no mode switcher', () => {
    const screenUtilsSource = readFileSync(path.join(root, 'src/lib/screen-utils.js'), 'utf8');
    const layoutConstants = readFileSync(path.join(root, 'src/lib/layout-constants.js'), 'utf8');
    const guiJsx = readFileSync(path.join(root, 'src/components/gui/gui.jsx'), 'utf8');
    const guiCss = readFileSync(path.join(root, 'src/components/gui/gui.css'), 'utf8');
    const stageWrapperJsx = readFileSync(
        path.join(root, 'src/components/stage-wrapper/stage-wrapper.jsx'), 'utf8');
    const stageJsx = readFileSync(path.join(root, 'src/components/stage/stage.jsx'), 'utf8');
    const stageContainer = readFileSync(path.join(root, 'src/containers/stage.jsx'), 'utf8');
    const stageHeaderJsx = readFileSync(
        path.join(root, 'src/components/stage-header/stage-header.jsx'), 'utf8');

    // The four-mode switcher is retired from constants and the GUI shell.
    assert.equal(layoutConstants.includes('STAGE_SIZE_MODES'), false, 'stage size modes removed');
    assert.ok(layoutConstants.includes('STAGE_DISPLAY_SIZES'), 'pane enum retained for contracts');
    assert.equal(screenUtilsSource.includes('resolveStageSize'), false, 'resolver removed');
    assert.equal(guiJsx.includes('react-responsive'), false, 'no MediaQuery stage breakpoint');
    assert.equal(guiJsx.includes('resolveStageSize'), false, 'no stage mode resolution');
    assert.ok(guiJsx.includes('stageSize={STAGE_DISPLAY_SIZES.full}'),
        'Blocks/TargetPane still receive a stage enum');

    // Fluid stage column: percentage basis, shrinkable, collapse for hide-stage.
    const stageColumn = guiCss.match(/^\.stage-and-target-wrapper \{([\s\S]*?)\n\}/m);
    assert.ok(stageColumn, '.stage-and-target-wrapper rule exists');
    assert.ok(stageColumn[1].includes('flex: 0 1 auto;'), 'stage column remains shrinkable');
    assert.ok(stageColumn[1].includes('width: 34%;'), 'stage column is percentage based');
    assert.ok(guiCss.includes(':global(.sa-stage-hidden) .stage-and-target-wrapper'),
        'hide-stage collapses the column');

    // Measurement and renderer resize path.
    assert.ok(stageWrapperJsx.includes('new ResizeObserver'), 'stage width measured by ResizeObserver');
    assert.ok(stageWrapperJsx.includes('availableWidth={availableWidth}'), 'width flows into Stage');
    assert.ok(stageContainer.includes('getRendererResizeDimensions'), 'renderer resize uses DPR cap');
    assert.ok(stageContainer.includes('if (!this.rect || !this.rect.width || !this.rect.height)'),
        'zero-size stage keeps its backing store');
    assert.ok(stageContainer.includes('getFluidStageDimensions'), 'container derives fluid dimensions');
    assert.ok(stageContainer.includes('getFullScreenStageDimensions'), 'fullscreen keeps viewport sizing');
    assert.ok(stageJsx.includes('stageDimensions'), 'stage renders measured dimensions');
    // hide-stage's anchor rows stay in the stage header, native slots inert.
    assert.ok(stageHeaderJsx.includes('noop'), 'native stage size buttons are inert slots');
    assert.ok(stageHeaderJsx.includes('smallStageSizeMessage') &&
        stageHeaderJsx.includes('largeStageSizeMessage') &&
        stageHeaderJsx.includes('fullStageSizeMessage'), 'three button slots retained for addon');

    // Compile the pure helpers and check the math directly.
    const compiledScreenUtils = transformSync(screenUtilsSource, {
        filename: 'screen-utils.js',
        babelrc: false,
        configFile: false,
        presets: [[presetEnv, {targets: {node: 'current'}, modules: 'commonjs'}]]
    }).code;
    const screenModule = {exports: {}};
    const sandbox = {
        module: screenModule,
        exports: screenModule.exports,
        console,
        location: {search: ''},
        URLSearchParams,
        window: {innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 2}
    };
    vm.createContext(sandbox);
    vm.runInContext(compiledScreenUtils, sandbox);
    const {
        getFluidStageDimensions,
        getFullScreenStageDimensions,
        getRendererResizeDimensions
    } = screenModule.exports;
    const customStageSize = {width: 480, height: 360};

    const fluid = getFluidStageDimensions(542, customStageSize);
    assert.equal(fluid.width, 540, 'fluid width removes the 1px borders');
    assert.equal(fluid.height, 405, 'fluid height keeps 4:3');
    assert.equal(fluid.scale, 540 / 480, 'fluid scale follows width');
    assert.equal(getFluidStageDimensions(0, customStageSize).width, 0, 'zero width stays zero');

    const full = getFullScreenStageDimensions(customStageSize);
    assert.equal(full.height, 1028, 'fullscreen fits window height minus menu/spacing');
    assert.equal(full.width, 1371, 'fullscreen keeps 4:3 within the window');

    sandbox.window.devicePixelRatio = 2;
    let resize = getRendererResizeDimensions(480, 360);
    assert.equal(resize.width, 480, 'DPR 2 keeps 1x width request (renderer makes it 2x)');
    assert.equal(resize.height, 360, 'DPR 2 keeps 1x height request');
    sandbox.window.devicePixelRatio = 3;
    resize = getRendererResizeDimensions(480, 360);
    assert.equal(resize.width, 320, 'DPR 3 pre-scales width by 2/3');
    assert.equal(resize.height, 240, 'DPR 3 pre-scales height by 2/3 so backing caps at 2x');
    sandbox.window.devicePixelRatio = 1;
    resize = getRendererResizeDimensions(480, 360);
    assert.equal(resize.width, 480, 'DPR 1 width unchanged');
    assert.equal(resize.height, 360, 'DPR 1 height unchanged');
});

const loadPureModule = (relativePath, globals = {}) => {
    const filename = path.join(root, relativePath);
    const code = transformSync(readFileSync(filename, 'utf8'), {
        filename,
        babelrc: false,
        configFile: false,
        presets: [[presetEnv, {targets: {node: 'current'}, modules: 'commonjs'}]]
    }).code;
    const module = {exports: {}};
    vm.runInNewContext(code, {module, exports: module.exports, console, ...globals}, {filename});
    return module.exports;
};

test('Stage 3 shell keeps the workspace mounted and adds right-area pages, sidebar dock and modal host', () => {
    const guiJsx = readFileSync(path.join(root, 'src/components/gui/gui.jsx'), 'utf8');
    const guiCss = readFileSync(path.join(root, 'src/components/gui/gui.css'), 'utf8');
    const menuBarJsx = readFileSync(path.join(root, 'src/components/menu-bar/menu-bar.jsx'), 'utf8');
    const menuBarCss = readFileSync(path.join(root, 'src/components/menu-bar/menu-bar.css'), 'utf8');
    const reducer = readFileSync(path.join(root, 'src/reducers/gui.js'), 'utf8');

    assert.ok(reducer.includes('workspacePageReducer'), 'workspace page reducer registered');
    for (const marker of ['<SettingsPage', '<AddonSettings', '<Welcome', 'data-right-workspace-host']) {
        assert.ok(guiJsx.includes(marker), 'gui shell includes ' + marker);
    }
    assert.ok(guiJsx.includes('styles.tabsPageHidden'), 'workspace is hidden, not unmounted, behind pages');
    assert.ok(guiJsx.indexOf('<Backpack') < guiJsx.indexOf('</MenuBar>'),
        'backpack mounts inside the sidebar MenuBar');
    assert.ok(guiCss.includes('.tabs-page-hidden'), 'page visibility CSS exists');
    assert.ok(guiCss.includes('.tabs-costumes .stage-and-target-wrapper'), 'costume mode hides stage column');
    assert.ok(guiCss.includes('.tabs-sounds .stage-and-target-wrapper'), 'sound mode hides stage column');
    assert.ok(guiCss.includes('visibility: hidden;'), 'hidden stage keeps measurable layout');

    for (const hook of ['styles.menuBar', 'styles.mainMenu', 'styles.fileGroup']) {
        assert.ok(menuBarJsx.includes(hook), 'frozen MenuBar hook retained: ' + hook);
    }
    for (const [jsxMarker, cssClass] of [
        ['styles.brandRow', '.brand-row'],
        ['styles.projectBlock', '.project-block'],
        ['styles.backpackDock', '.backpack-dock'],
        ['styles.sidebarFooter', '.sidebar-footer']
    ]) {
        assert.ok(menuBarJsx.includes(jsxMarker) && menuBarCss.includes(cssClass),
            'sidebar region exists: ' + jsxMarker);
    }
    assert.ok(menuBarJsx.includes('onOpenSettingsPage'), 'settings navigation opens a page');
    assert.ok(menuBarJsx.includes('onOpenAdvancedSettings'), 'advanced navigation opens a page');
});

test('Stage 3 modals portal into the right workspace and notifications stay in its bottom-right', () => {
    const modalJsx = readFileSync(path.join(root, 'src/components/modal/modal.jsx'), 'utf8');
    const modalCss = readFileSync(path.join(root, 'src/components/modal/modal.css'), 'utf8');
    const confirmDialog = readFileSync(path.join(root, 'src/lib/confirm-dialog.jsx'), 'utf8');
    const guiCss = readFileSync(path.join(root, 'src/components/gui/gui.css'), 'utf8');
    assert.ok(modalJsx.includes('data-right-workspace-host'), 'modal parent selector uses right host');
    assert.ok(modalJsx.includes('ariaHideApp={false}'), 'sidebar is not aria-hidden by modals');
    assert.ok(modalCss.includes('position: absolute;'), 'modal overlay is workspace-relative');
    assert.ok(confirmDialog.includes('data-right-workspace-host'), 'imperative confirm uses right host');
    assert.ok(guiCss.includes('bottom: $gap-lg;') && guiCss.includes('right: $gap-lg;'),
        'notifications anchor to the right-bottom corner');
});

test('Stage 3 addon embedding removes global side effects and the search result cap', () => {
    const settingsJsx = readFileSync(path.join(root, 'src/addons/settings/settings.jsx'), 'utf8');
    const settingsCss = readFileSync(path.join(root, 'src/addons/settings/settings.css'), 'utf8');
    const channels = readFileSync(path.join(root, 'src/addons/channels.js'), 'utf8');
    assert.equal(settingsJsx.includes('slice(0, 20)'), false, 'embedded search is not truncated');
    assert.ok(settingsJsx.includes('embedded'), 'shared component supports embedded mode');
    assert.ok(settingsJsx.includes('onReloadRequest'), 'embedded reload is authorized by the host');
    assert.ok(channels.includes('postChange') && channels.includes('postReload'),
        'publisher channels are separate from receiver channels');
    assert.equal(/^body\s*\{/m.test(settingsCss), false, 'addon page CSS does not style global body');
});

test('Stage 4 removes accent and alignment UI and keeps only gui/blocks persistence', () => {
    const settingsMenu = readFileSync(path.join(root, 'src/components/menu-bar/settings-menu.jsx'), 'utf8');
    const menuBar = readFileSync(path.join(root, 'src/components/menu-bar/menu-bar.jsx'), 'utf8');
    const twReducer = readFileSync(path.join(root, 'src/reducers/tw.js'), 'utf8');
    const persistence = readFileSync(path.join(root, 'src/lib/themes/themePersistance.js'), 'utf8');
    assert.equal(settingsMenu.includes('TWAccentThemeMenu'), false, 'accent menu entry removed');
    assert.equal(settingsMenu.includes('TWMenuBarAlignmentMenu'), false, 'alignment menu entry removed');
    assert.equal(menuBar.includes('menuBarAlignment'), false, 'menu bar no longer reads alignment');
    assert.equal(twReducer.includes('tw:menuBarAlignment'), false, 'alignment storage key retired');
    assert.equal(twReducer.includes('menuBarAlignment'), false, 'alignment reducer state retired');
    assert.equal(persistence.includes('customAccent:'), false, 'custom accent is not persisted');
});

test('Stage 4 GUI tokens and new UI styles contain no pure black or white', () => {
    const {themes: {GUI_MAP}} = createHarness();
    const assertTinted = value => {
        if (typeof value !== 'string') return;
        const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(value.trim());
        if (hex) {
            let digits = hex[1];
            if (digits.length <= 4) digits = digits.split('').map(digit => digit + digit).join('');
            const channels = [0, 2, 4].map(offset => parseInt(digits.slice(offset, offset + 2), 16));
            assert.equal(channels.every(channel => channel === 0), false, `pure black token: ${value}`);
            assert.equal(channels.every(channel => channel === 255), false, `pure white token: ${value}`);
        }
        const rgb = /^rgba?\(([^)]+)\)$/i.exec(value.trim());
        if (rgb) {
            const channels = rgb[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3)
                .map(part => part.endsWith('%') ? parseFloat(part) * 2.55 : parseFloat(part));
            assert.equal(channels.every(channel => channel === 0), false, `pure black token: ${value}`);
            assert.equal(channels.every(channel => channel === 255), false, `pure white token: ${value}`);
        }
        const hsl = /^hsla?\(([^)]+)\)$/i.exec(value.trim());
        if (hsl) {
            const parts = hsl[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
            assert.equal(parts[1] === 0 && (parts[2] === 0 || parts[2] === 100), false,
                `pure black/white token: ${value}`);
        }
    };
    const resolve = (name, colors, seen = new Set()) => {
        if (seen.has(name)) return '';
        seen.add(name);
        const value = colors[name];
        if (typeof value !== 'string') return '';
        const alias = /^var\(--([\w-]+)\)$/.exec(value.trim());
        return alias ? resolve(alias[1], colors, seen) : value;
    };
    for (const [gui, palette] of Object.entries(GUI_MAP)) {
        for (const [name, value] of Object.entries(palette.guiColors)) {
            if (name === 'color-scheme') continue;
            assertTinted(resolve(name, palette.guiColors));
        }
    }
    for (const relativePath of [
        'src/components/settings-page/settings-page.css',
        'src/components/welcome/welcome.css',
        'src/components/menu-bar/menu-bar.css',
        'src/components/modal/modal.css',
        'src/components/gui/gui.css',
        'src/addons/settings/settings.css'
    ]) {
        const css = readFileSync(path.join(root, relativePath), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const literal of css.match(/#[\da-f]{3,8}\b|rgba?\([^)]+\)|hsla?\([^)]+\)/gi) || []) {
            assertTinted(literal);
        }
    }
});

test('Stage 4 requested surface ramps and dark font-weight compensation are applied', () => {
    const {themes: {GUI_MAP}} = createHarness();
    assert.equal(GUI_MAP.lumen.guiColors['ui-primary'], '#fcfcfb');
    assert.equal(GUI_MAP.lumen.guiColors['ui-secondary'], '#f5f5f3');
    assert.equal(GUI_MAP.lumen.guiColors['font-weight-normal'], '400');
    assert.equal(GUI_MAP.lumen.guiColors['font-weight-medium'], '500');
    assert.equal(GUI_MAP.lumen.guiColors['font-weight-bold'], '700');
    for (const gui of ['onyx', 'hearth']) {
        assert.equal(GUI_MAP[gui].guiColors['ui-primary'], '#0b0b0a');
        assert.equal(GUI_MAP[gui].guiColors['ui-secondary'], '#151515');
        assert.equal(GUI_MAP[gui].guiColors['ui-tertiary'], '#1a1a19');
        assert.equal(GUI_MAP[gui].guiColors['ui-modal-background'], '#20201e');
        assert.equal(GUI_MAP[gui].guiColors['font-weight-normal'], '360');
        assert.equal(GUI_MAP[gui].guiColors['font-weight-medium'], '460');
        assert.equal(GUI_MAP[gui].guiColors['font-weight-bold'], '660');
    }
});

test('Stage 4 UI contrast clamps and changes neutral tokens without touching semantic colors', () => {
    const {themes: {Theme, normalizeUiContrast, applyUiContrast, UI_CONTRAST_STORAGE_KEY}} = createHarness();
    assert.equal(UI_CONTRAST_STORAGE_KEY, 'tw:ui-contrast');
    assert.equal(normalizeUiContrast(-10), 0);
    assert.equal(normalizeUiContrast(140), 100);
    assert.equal(normalizeUiContrast('invalid'), 0);
    for (const theme of [Theme.lumen, Theme.onyx, Theme.hearth]) {
        const colors = theme.getGuiColors();
        const adjusted = applyUiContrast(colors, 70);
        assert.notDeepEqual(adjusted, colors);
        assert.equal(adjusted['motion-primary'], colors['motion-primary']);
        assert.equal(adjusted['looks-secondary'], colors['looks-secondary']);
        assert.deepEqual(theme.getBlockColors(), Theme[theme.gui].getBlockColors());
    }
});

test('Stage 5 onboarding asks all four questions and applies only theme, tab and tip presets', () => {
    const source = readFileSync(path.join(root, 'src/components/welcome/welcome.jsx'), 'utf8');
    for (const marker of ['experience', 'primaryUse', 'appearance', 'density', 'onComplete', 'onSkip']) {
        assert.ok(source.includes(marker), 'welcome flow includes ' + marker);
    }
    const storage = new MemoryStorage();
    const {getOnboardingPreset, getWelcomeSeen, markWelcomeSeen} = loadPureModule(
        'src/lib/onboarding-presets.js', {localStorage: storage});
    assert.equal(getWelcomeSeen(), false);
    assert.deepEqual(JSON.parse(JSON.stringify(getOnboardingPreset({
        experience: 'new', appearance: 'lumen', density: 'compact', primaryUse: 'animation-story'
    }))), {guiMode: 'lumen', tabIndex: 1, tipKey: 'tw.welcome.tip.new.compact'});
    assert.deepEqual(JSON.parse(JSON.stringify(getOnboardingPreset({
        experience: 'experienced', appearance: 'hearth', density: 'comfortable', primaryUse: 'games'
    }))), {guiMode: 'hearth', tabIndex: 0, tipKey: 'tw.welcome.tip.experienced.comfortable'});
    assert.equal(Object.hasOwn(getOnboardingPreset({density: 'compact'}), 'density'), false,
        'density is not part of the applied preset');
    assert.equal(markWelcomeSeen(), true);
    assert.equal(storage.getItem('tw:welcome-seen'), '1');
    assert.equal(getWelcomeSeen(), true);
    storage.getItem = () => { throw new Error('storage unavailable'); };
    assert.equal(getWelcomeSeen(), false);
    storage.setItem = () => { throw new Error('storage unavailable'); };
    assert.equal(markWelcomeSeen(), false);
});

test('Stage 3–5 controls use borderless layering and double-ring focus instead of outlines', () => {
    for (const relativePath of [
        'src/components/settings-page/settings-page.css',
        'src/components/welcome/welcome.css',
        'src/components/menu-bar/menu-bar.css'
    ]) {
        const css = readFileSync(path.join(root, relativePath), 'utf8');
        assert.ok(css.includes('outline: none;'), relativePath + ' removes default outline');
        const focusShadow = css.match(/outline: none;\s*box-shadow:\s*([^;]+);/);
        assert.ok(focusShadow && focusShadow[1].split(',').length >= 2,
            relativePath + ' defines layered focus rings');
    }
});

test('Stage 3–5 source no longer contains the retired alignment storage or accent menu', () => {
    for (const relativePath of [
        'src/components/menu-bar/settings-menu.jsx',
        'src/components/menu-bar/menu-bar.jsx',
        'src/reducers/tw.js',
        'src/reducers/menus.js'
    ]) {
        const source = readFileSync(path.join(root, relativePath), 'utf8');
        assert.equal(source.includes('tw:menuBarAlignment'), false, relativePath);
        assert.equal(source.includes('TWAccentThemeMenu'), false, relativePath);
        assert.equal(source.includes('TWMenuBarAlignmentMenu'), false, relativePath);
    }
});

