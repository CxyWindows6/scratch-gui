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
        ...['menu-bar-menu.jsx', 'tw-theme-accent.jsx', 'tw-custom-color-dialog.jsx']
            .map(name => path.join(menuDirectory, name))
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

// Component handlers need synchronous local state, not a renderer or a fake Redux store.
const instantiate = (Component, props) => {
    const component = new Component(props);
    component.setState = update => {
        component.state = {...component.state, ...(typeof update === 'function' ? update(component.state, props) : update)};
    };
    return component;
};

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

test('all three GUI themes preserve independent blocks and custom accent choices', () => {
    const {themes: {Theme, ACCENT_BLUE, ACCENT_CUSTOM, ACCENT_ORANGE}} = createHarness();
    const guiBackgrounds = new Set();
    for (const gui of ['lumen', 'onyx', 'hearth']) {
        for (const blocks of ['three', 'dark', 'high-contrast', 'custom']) {
            const original = new Theme(ACCENT_BLUE, gui, blocks, '#123456');
            const custom = original.set('customAccent', ' #AbC ');
            assert.notEqual(custom, original);
            assert.deepEqual(settings(original), {accent: ACCENT_BLUE, gui, blocks, customAccent: '#123456'});
            assert.deepEqual(settings(custom), {accent: ACCENT_CUSTOM, gui, blocks, customAccent: '#aabbcc'});
            assert.equal(custom.getGuiColors()['motion-primary'], '#aabbcc');
            assert.equal(custom.getBlockColors().checkboxActiveBackground, '#aabbcc');
            assert.equal(custom.isDark(), gui !== 'lumen');
            assert.equal(custom.getGuiColors()['color-scheme'], gui === 'lumen' ? 'light' : 'dark');
            guiBackgrounds.add(custom.getGuiColors()['ui-primary']);

            const alternateGui = gui === 'lumen' ? 'onyx' : 'lumen';
            assert.deepEqual(settings(custom.set('gui', alternateGui)), {...settings(custom), gui: alternateGui});
            const alternateBlocks = blocks === 'three' ? 'high-contrast' : 'three';
            assert.deepEqual(settings(custom.set('blocks', alternateBlocks)), {...settings(custom), blocks: alternateBlocks});
            const preset = custom.set('accent', ACCENT_ORANGE);
            assert.deepEqual(settings(preset), {...settings(custom), accent: ACCENT_ORANGE});
            assert.equal(preset.set('accent', ACCENT_CUSTOM).getGuiColors()['motion-primary'], '#aabbcc');
        }
    }
    assert.equal(guiBackgrounds.size, 3, 'three GUI modes must not collapse to fewer than three distinct ui-primary backgrounds');
});

test('theme persistence round-trips every GUI, independent blocks and normalized custom accent', () => {
    const harness = createHarness();
    const {Theme, ACCENT_CUSTOM, ACCENT_BLUE} = harness.themes;
    const {persistTheme, detectTheme} = harness.persistence();
    for (const gui of ['lumen', 'onyx', 'hearth']) {
        const theme = new Theme(ACCENT_CUSTOM, gui, 'high-contrast', '#AbC');
        persistTheme(theme);
        assert.deepEqual(JSON.parse(harness.storage.getItem('tw:theme')), {
            gui, accent: ACCENT_CUSTOM, customAccent: '#aabbcc', blocks: 'high-contrast'
        });
        assert.deepEqual(settings(detectTheme()), settings(theme));
    }
    const presetWithRememberedCustom = new Theme(ACCENT_BLUE, 'hearth', 'dark', '#123456');
    persistTheme(presetWithRememberedCustom);
    assert.equal(JSON.parse(harness.storage.getItem('tw:theme')).customAccent, '#123456');
    assert.deepEqual(settings(detectTheme()), settings(presetWithRememberedCustom));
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

test('legacy custom colour migrates once, saving replacement before removing old keys', () => {
    const storage = new MemoryStorage({
        'tw:theme': JSON.stringify({gui: 'midnight', blocks: 'dark'}),
        'surge:mdui-theme': 'dark',
        'surge:mdui-palette': 'custom',
        'surge:mdui-custom-color': ' #AbC '
    });
    const harness = createHarness({storage});
    const {detectTheme} = harness.persistence();
    const migrated = detectTheme();
    assert.deepEqual(settings(migrated), {accent: 'custom', gui: 'onyx', blocks: 'dark', customAccent: '#aabbcc'});
    assert.deepEqual(JSON.parse(storage.getItem('tw:theme')), settings(migrated));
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

test('legacy built-in and named custom palettes retain their colours during migration', () => {
    for (const [palette, accent, customAccent] of [
        ['orange', 'orange', '#123456'], ['lagoon', 'custom', '#00696d'], ['fern', 'custom', '#386a20']
    ]) {
        const harness = createHarness({storage: new MemoryStorage({
            'tw:theme': JSON.stringify({gui: 'ember', blocks: 'high-contrast', customAccent: '#123456'}),
            'surge:mdui-palette': palette
        })});
        assert.deepEqual(settings(harness.persistence().detectTheme()), {
            accent, gui: 'hearth', blocks: 'high-contrast', customAccent
        });
    }
});

test('failed migration writes preserve legacy data and do not prevent applying it for this session', () => {
    const storage = new MemoryStorage({
        'surge:mdui-theme': 'dark', 'surge:mdui-palette': 'custom', 'surge:mdui-custom-color': '#123456'
    });
    storage.setItem = () => { throw new Error('quota exceeded'); };
    const harness = createHarness({storage});
    const {detectTheme, persistTheme} = harness.persistence();
    assert.deepEqual(settings(detectTheme()), {accent: 'custom', gui: 'onyx', blocks: 'three', customAccent: '#123456'});
    assert.equal(storage.getItem('surge:mdui-custom-color'), '#123456');
    assert.deepEqual(storage.operations, [], 'legacy keys must survive until a replacement can be saved');
    assert.doesNotThrow(() => persistTheme(harness.themes.Theme.lumen));

    storage.getItem = () => { throw new Error('storage unavailable'); };
    assert.deepEqual(settings(detectTheme()), settings(harness.themes.Theme.lumen));
});

test('AccentThemeMenu reset restores orange and the default custom colour without changing GUI or blocks', () => {
    const harness = createHarness();
    const {Theme, ACCENT_CUSTOM, ACCENT_ORANGE, DEFAULT_CUSTOM_ACCENT_COLOR} = harness.themes;
    // The identity connect stub gives us the actual default-exported component.
    const AccentThemeMenu = harness.menu('tw-theme-accent.jsx').default;
    for (const gui of ['lumen', 'onyx', 'hearth']) {
        for (const blocks of ['three', 'dark', 'high-contrast', 'custom']) {
            const current = new Theme(ACCENT_CUSTOM, gui, blocks, '#123456');
            const changed = [];
            const menu = instantiate(AccentThemeMenu, {theme: current, onChangeTheme: theme => changed.push(theme)});
            menu.setState({customDialogOpen: true});
            menu.handleReset();
            assert.equal(changed.length, 1);
            assert.ok(changed[0] instanceof Theme);
            assert.notEqual(changed[0], current);
            assert.deepEqual(settings(changed[0]), {accent: ACCENT_ORANGE, gui, blocks, customAccent: DEFAULT_CUSTOM_ACCENT_COLOR});
            assert.equal(current.customAccent, '#123456');
            assert.equal(menu.state.customDialogOpen, false);
        }
    }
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
            const simple = part.trim().replace(':not(:disabled)', '');
            const match = /^([a-z][\w-]*)?(?:\[([\w-]+)(?:=["']?([^"'\]]+)["']?)?\])?$/i.exec(simple);
            assert.ok(match && (match[1] || match[2]), `Unsupported fixture selector: ${part}`);
            return (!enabledOnly || !this.disabled) && (!match[1] || this.tagName === match[1]) &&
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
    const trigger = element('button');
    const otherMenu = element('ul', {}, element('li', {}, element('button')));
    const rootElement = element('div', {}, trigger, menu, otherMenu);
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

const dialogFixture = () => {
    const harness = createHarness();
    const Dialog = harness.menu('tw-custom-color-dialog.jsx').default;
    const calls = {applied: [], closed: 0, reset: 0};
    const dialog = instantiate(Dialog, {
        open: true, color: '#123456', isCustomActive: true,
        intl: {locale: 'en', formatMessage: message => message.defaultMessage},
        onApply: color => calls.applied.push(color),
        onRequestClose: () => calls.closed++,
        onReset: () => calls.reset++
    });
    return {dialog, calls};
};

const descendants = node => {
    if (!node || typeof node !== 'object') return [];
    if (Array.isArray(node)) return node.flatMap(descendants);
    return [node, ...descendants(node.props?.children)];
};
const dialogButton = (tree, id) => {
    const button = descendants(tree).find(node => node.type === 'button' &&
        descendants(node.props.children).some(child => child.props?.id === id));
    assert.ok(button, `Missing dialog button ${id}`);
    return button;
};

test('CustomColorDialog cancels only a same-target backdrop click outside its client rectangle', () => {
    const {dialog, calls} = dialogFixture();
    const tree = dialog.render();
    assert.equal(tree.type, 'dialog');
    const currentTarget = {getBoundingClientRect: () => ({left: 100, right: 300, top: 200, bottom: 400})};
    for (const [clientX, clientY] of [[150, 250], [100, 200], [300, 400]]) {
        tree.props.onClick({target: currentTarget, currentTarget, clientX, clientY, pageX: 9999, pageY: 9999});
    }
    tree.props.onClick({target: {}, currentTarget, clientX: 0, clientY: 0});
    assert.equal(calls.closed, 0, 'dialog padding, boundaries and descendant clicks are not the backdrop');
    for (const [clientX, clientY] of [[99, 250], [301, 250], [150, 199], [150, 401]]) {
        const before = calls.closed;
        tree.props.onClick({target: currentTarget, currentTarget, clientX, clientY, pageX: 150, pageY: 250});
        assert.equal(calls.closed, before + 1, 'each side outside the client rectangle cancels');
    }
    assert.deepEqual(calls.applied, []);
});

test('CustomColorDialog native Escape and Cancel button close without applying the draft', () => {
    for (const action of ['escape', 'cancel']) {
        const {dialog, calls} = dialogFixture();
        dialog.handleHexChange({target: {value: '#AbC'}});
        const tree = dialog.render();
        if (action === 'escape') tree.props.onCancel({type: 'cancel'});
        else dialogButton(tree, 'tw.customColor.cancel').props.onClick();
        assert.equal(calls.closed, 1, action);
        assert.deepEqual(calls.applied, [], action);
        assert.equal(calls.reset, 0, action);
    }
});

test('CustomColorDialog rejects invalid draft even if Apply is invoked, then applies corrected normalized hex', () => {
    const {dialog, calls} = dialogFixture();
    for (const value of ['#12', '#12345', '#1234567', '#ggg', 'red']) {
        dialog.handleHexChange({target: {value}});
        const apply = dialogButton(dialog.render(), 'tw.customColor.apply');
        assert.equal(apply.props.disabled, true, value);
        apply.props.onClick();
        assert.deepEqual(calls.applied, [], value);
    }
    dialog.handleHexChange({target: {value: ' #AbC '}});
    const apply = dialogButton(dialog.render(), 'tw.customColor.apply');
    assert.equal(apply.props.disabled, false);
    apply.props.onClick();
    assert.deepEqual(calls.applied, ['#aabbcc']);
    assert.equal(calls.closed, 0, 'only onApply owns committing the valid draft');
});
