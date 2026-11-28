#!/usr/bin/env node
// Surge Editor — MD3 token contract checker & Material You palette generator.
//
//   node src/lib/mdui-theme/check-tokens.mjs           verify everything
//   node src/lib/mdui-theme/check-tokens.mjs --emit    print palettes.css to stdout
//   node src/lib/mdui-theme/check-tokens.mjs --write   regenerate palettes.css in place
//
// This script IS the "change one seed and the whole app follows" guarantee:
//
//   1. SEEDS below is the only place a brand colour is written down.
//      palettes.css is regenerated from it with the same Material You
//      implementation mdui uses (@material/material-color-utilities), including
//      the surface-container tone ladder mdui patches on top of the library.
//      Any drift between SEEDS and palettes.css fails the check.
//   2. md3-tokens.js (JS) and tokens.css (CSS) must declare identical values, so
//      inline styles and stylesheets cannot diverge.
//   3. Every var(--mdui-*) referenced by tokens.css must exist in
//      node_modules/mdui/mdui.css. A typo fails the check instead of silently
//      resolving to nothing in the browser.
//   4. Every var(--surge-*) used anywhere under src/ must be defined by
//      tokens.css. A component that invents a token name fails the check.
//
// Exits non-zero on failure and prints every problem it found, not just the first.

import {readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Scheme, CorePalette, argbFromHex} from '@material/material-color-utilities';

const HERE = dirname(fileURLToPath(import.meta.url));
const GUI_ROOT = resolve(HERE, '../../..');
const SRC_ROOT = resolve(GUI_ROOT, 'src');

/* ------------------------------------------------------------------ *
 * 1. THE SEEDS — read from ./palette-seeds.json, which the browser imports
 *    through ./md3-palettes.js. There is deliberately NO copy of the list in
 *    this file.
 *
 *    History: this script and md3-palettes.js used to hold separate lists. They
 *    drifted (this one had 8 ids using 'orange', the browser had 4 using 'surge'),
 *    and the browser ended up defaulting to an id with no block in palettes.css,
 *    so every first paint fell through to mdui's stock scheme. Check 6 below now
 *    makes that class of drift impossible.
 * ------------------------------------------------------------------ */
const SEED_SOURCE = JSON.parse(readFileSync(join(HERE, 'palette-seeds.json'), 'utf8'));
const SEEDS = SEED_SOURCE.seeds;
const DEFAULT_PALETTE = SEED_SOURCE.defaultPalette;

// mdui/internal/colorScheme.js patches these eight roles on top of
// Scheme.light()/Scheme.dark() because material-color-utilities does not ship
// them yet (material-foundation/material-color-utilities#98). Keep in sync.
const SURFACE_TONES_LIGHT = {
    'surface-dim': 87,
    'surface-bright': 98,
    'surface-container-lowest': 100,
    'surface-container-low': 96,
    'surface-container': 94,
    'surface-container-high': 92,
    'surface-container-highest': 90
};
const SURFACE_TONES_DARK = {
    'surface-dim': 6,
    'surface-bright': 24,
    'surface-container-lowest': 4,
    'surface-container-low': 10,
    'surface-container': 12,
    'surface-container-high': 17,
    'surface-container-highest': 22
};

// Declaration order mirrors the `--mdui-color-{role}: var(--mdui-color-{role}-light)`
// passthrough list in mdui.css, so the generated file reads like the library it shadows.
const ROLE_ORDER = [
    'primary', 'primary-container', 'on-primary', 'on-primary-container',
    'inverse-primary', 'secondary', 'secondary-container', 'on-secondary',
    'on-secondary-container', 'tertiary', 'tertiary-container', 'on-tertiary',
    'on-tertiary-container', 'surface', 'surface-dim', 'surface-bright',
    'surface-container-lowest', 'surface-container-low', 'surface-container',
    'surface-container-high', 'surface-container-highest', 'surface-variant',
    'on-surface', 'on-surface-variant', 'inverse-surface', 'inverse-on-surface',
    'background', 'on-background', 'error', 'error-container', 'on-error',
    'on-error-container', 'outline', 'outline-variant', 'shadow',
    'surface-tint-color', 'scrim'
];

const kebab = key => key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const components = argb => [(argb >> 16) & 0xff, (argb >> 8) & 0xff, argb & 0xff].join(', ');

/**
 * Build the light + dark Material You halves for one seed.
 * @param {string} hex Seed colour, e.g. '#ff6b35'.
 * @returns {{light: object, dark: object}} role -> 'R, G, B' components.
 */
const schemeFor = hex => {
    const argb = argbFromHex(hex);
    const light = Scheme.light(argb).toJSON();
    const dark = Scheme.dark(argb).toJSON();
    const palette = CorePalette.of(argb);
    for (const [role, tone] of Object.entries(SURFACE_TONES_LIGHT)) light[role] = palette.n1.tone(tone);
    for (const [role, tone] of Object.entries(SURFACE_TONES_DARK)) dark[role] = palette.n1.tone(tone);
    light['surface-tint-color'] = light.primary;
    dark['surface-tint-color'] = dark.primary;
    const convert = scheme => Object.fromEntries(
        Object.entries(scheme).map(([role, value]) => [kebab(role), components(value)])
    );
    return {light: convert(light), dark: convert(dark)};
};

const declarations = (scheme, indent) => {
    const out = [`${indent}/* light */`];
    for (const role of ROLE_ORDER) out.push(`${indent}--mdui-color-${role}-light: ${scheme.light[role]};`);
    out.push(`${indent}/* dark */`);
    for (const role of ROLE_ORDER) out.push(`${indent}--mdui-color-${role}-dark: ${scheme.dark[role]};`);

    return out.join('\n');
};

/**
 * Resolved (mode-independent) role variables for one half of a scheme.
 *
 * These are NOT redundant with the -light/-dark halves. mdui.css resolves
 * --mdui-color-<role> indirectly, from `.mdui-theme-light,:root` — specificity
 * (0,1,0). setColorScheme() appends a <style> element to <head> that sets
 * --mdui-color-<role> directly, and because it is later in the document it wins
 * any specificity tie. Emitting the resolved value here, inside a selector that
 * outranks that tie, is what makes a Surge palette actually take effect while
 * setColorScheme() is alive.
 *
 * The mode matters: the caller must emit the light half from a (0,1,1) selector
 * and the dark half from a (0,2,1) one, otherwise a hardcoded light value would
 * beat mdui's own dark-mode switch and dark mode would silently break.
 */
const resolvedDeclarations = (scheme, mode, indent) => ROLE_ORDER
    .map(role => `${indent}--mdui-color-${role}: var(--mdui-color-${role}-${mode});`)
    .join('\n');

const HEADER = `/* Surge Editor — Material You palettes (GENERATED, do not hand-edit)
   ==================================================================
   Every palette below is a real Material You scheme generated by
   @material/material-color-utilities — the same library and the same code path
   mdui's setColorScheme() uses, including the surface-container tone ladder the
   library itself does not ship (see mdui/internal/colorScheme.js).

   Regenerate / verify with:
       node src/lib/mdui-theme/check-tokens.mjs           # verify (exit 1 on drift)
       node src/lib/mdui-theme/check-tokens.mjs --emit    # print this file
       node src/lib/mdui-theme/check-tokens.mjs --write   # rewrite this file

   The SEEDS list in check-tokens.mjs is the single source of truth for every
   colour in the app. Change a seed there, rerun with --write, and every
   --surge-color-* consumer re-themes: the menu bar, panels, stage chrome,
   dialogs, settings, every mdui component, and the legacy --ui-* variables that
   src/lib/themes/guiHelpers.js derives from the mdui tokens.

   How a palette is selected
   -------------------------
   Purely by an attribute on <html>:
       <html data-surge-palette="${DEFAULT_PALETTE}">     the default (brand seed)
       <html data-surge-palette="lagoon">   any id from SEEDS
       <html data-surge-palette="custom">   no override: mdui's own scheme wins
       (attribute absent)                   same as "${DEFAULT_PALETTE}"
   Light/dark is orthogonal and owned by mdui: <html class="mdui-theme-light|
   dark|auto"> picks the -light or -dark half of the SAME palette, so every
   palette x mode combination works.

   Priority, highest first
   -----------------------
   1. html[data-surge-palette="<id>"]        specificity (0,1,1)
   2. html:root:not([data-surge-palette])     specificity (0,2,1) — the pre-JS default
   3. .mdui-custom-color-scheme-* (setColorScheme) and mdui's :root defaults (0,1,0)
   data-surge-palette="custom" matches neither Surge rule, which is what lets a
   legacy accent with no palette equivalent (see md3-palettes.js) keep mdui's own
   generated scheme instead of being silently overridden. Because 1 and 2 both beat
   3, the Surge palette wins regardless of webpack bundle order.
*/`;

/**
 * One palette block: the -light/-dark halves under the given selector, then the
 * resolved roles under selector + darkSelector so light and dark each resolve to
 * the right half while still outranking mdui's own resolution.
 * @param {string} selector Selector carrying the light half, e.g.
 *     'html[data-surge-palette="orange"]'.
 * @param {string} darkSelector Selector for the dark override, one class heavier.
 * @param {string} seed Seed colour.
 */
const paletteBlock = (selector, darkSelector, seed) => {
    const scheme = schemeFor(seed);
    const out = [`${selector} {`, declarations(scheme, '    '), '}', ''];
    out.push('/* Resolved roles. Kept in a separate rule so the dark override can win on',
        '   specificity; see resolvedDeclarations() for why they exist at all. */');
    out.push(`${selector} {`, resolvedDeclarations(scheme, 'light', '    '), '}', '');
    if (darkSelector) {
        out.push(darkSelector.replace(/\n/g, '\n') + ' {');
        out.push(resolvedDeclarations(scheme, 'dark', '    '));
        out.push('}', '');
    }
    return out.join('\n');
};

const emitPalettesCss = () => {
    const out = [HEADER, ''];
    const first = SEEDS[0];
    out.push(`/* Default palette (pre-JS first paint + missing attribute): ${first.label} ${first.seed} */`);
    // No attribute at all: the widest selector, so it also covers pre-JS paint.
    out.push(paletteBlock('html:root:not([data-surge-palette])', '', first.seed).trimEnd(), '');
    // .mdui-theme-dark only. .mdui-theme-auto must NOT be listed here: in auto
    // mode the dark half applies only when the system prefers dark, which is what
    // the @media rule below expresses. Listing .mdui-theme-auto here would be a
    // (0,2,1) rule that outranks the light half unconditionally and force dark on
    // every system.
    out.push(`html:root:not([data-surge-palette]).mdui-theme-dark {`,
        resolvedDeclarations(schemeFor(first.seed), 'dark', '    '),
        '}', '');
    out.push('@media (prefers-color-scheme: dark) {',
        '    html:root:not([data-surge-palette]).mdui-theme-auto {',
        resolvedDeclarations(schemeFor(first.seed), 'dark', '        '),
        '    }',
        '}', '');
    for (const entry of SEEDS) {
        out.push(`/* ${entry.id} — ${entry.label} ${entry.seed} — ${entry.note} */`);
        const selector = `html[data-surge-palette="${entry.id}"]`;
        out.push(paletteBlock(selector, '', entry.seed).trimEnd(), '');
        out.push(`${selector}.mdui-theme-dark {`,
            resolvedDeclarations(schemeFor(entry.seed), 'dark', '    '),
            '}', '');
        out.push('@media (prefers-color-scheme: dark) {',
            `    ${selector}.mdui-theme-auto {`,
            resolvedDeclarations(schemeFor(entry.seed), 'dark', '        '),
            '    }',
            '}', '');
    }
    out.push('/*');
    out.push(' * data-surge-palette="custom" deliberately declares nothing so mdui\'s own');
    out.push(' * scheme (the <style> element setColorScheme() injects for the current legacy');
    out.push(' * accent) stays in charge. See md3-theme-sync.js for when that is used.');
    out.push(' */');
    return out.join('\n');
};

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */
const normalize = value => String(value).replace(/\s+/g, '').replace(/;+$/, '');

const walk = dir => {
    const out = [];
    for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === 'generated') continue;
        const full = join(dir, name);
        if (statSync(full).isDirectory()) out.push(...walk(full));
        else out.push(full);
    }
    return out;
};

/** Parse the FIRST `--name: value` declaration for each custom property in a CSS text. */
const parseDeclarations = css => {
    const map = new Map();
    for (const match of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}]+)/g)) {
        if (!map.has(match[1])) map.set(match[1], match[2].trim());
    }
    return map;
};

const problems = [];
const fail = (category, message) => problems.push({category, message});

/* Check 1 — SEEDS reproduce exactly the checked-in palettes.css. */
const checkPalettes = () => {
    const actual = readFileSync(join(HERE, 'palettes.css'), 'utf8');
    if (normalize(actual) !== normalize(emitPalettesCss())) {
        fail('palettes', 'palettes.css is out of date — run: node src/lib/mdui-theme/check-tokens.mjs --write');
    }
    const declared = parseDeclarations(actual);
    for (const entry of SEEDS) {
        for (const role of ROLE_ORDER) {
            for (const mode of ['light', 'dark']) {
                if (!declared.has(`--mdui-color-${role}-${mode}`)) {
                    fail('palettes', `${entry.id}: missing --mdui-color-${role}-${mode}`);
                }
            }
        }
    }
};

/* Check 2 — md3-tokens.js and tokens.css agree. */
const checkContract = async () => {
    const css = readFileSync(join(HERE, 'tokens.css'), 'utf8');
    const jsSource = readFileSync(join(HERE, 'md3-tokens.js'), 'utf8');
    // md3-tokens.js is ESM while package.json has no "type": "module", so load it
    // through a data: URL rather than a relative import.
    const tokens = await import(`data:text/javascript;base64,${Buffer.from(jsSource).toString('base64')}`);
    const declared = parseDeclarations(css);

    const expectSame = (name, value) => {
        if (!declared.has(name)) return fail('contract', `tokens.css is missing ${name}`);
        if (normalize(declared.get(name)) !== normalize(value)) {
            fail('contract', `${name}: tokens.css has "${declared.get(name)}" but md3-tokens.js has "${value}"`);
        }
    };
    // Tokens that delegate through var() must stay delegated in JS too, so
    // md3-tokens.js can never hardcode a shadow.
    const expectReference = (name, value) => {
        if (!declared.has(name)) return fail('contract', `tokens.css is missing ${name}`);
        if (!/^var\(--surge-[a-z0-9-]+\)$/.test(String(value))) {
            fail('contract', `md3-tokens.js ${name} must be a var(--surge-*) reference, got "${value}"`);
            return;
        }
        const referenced = String(value).slice(4, -1);
        if (!declared.has(referenced)) fail('contract', `md3-tokens.js ${name} references undefined ${referenced}`);
    };

    for (const [key, value] of Object.entries(tokens.SPACE)) expectSame(`--surge-space-${key}`, value);
    expectSame('--surge-space-unit', tokens.SPACE_UNIT);
    for (const [key, value] of Object.entries(tokens.SHAPE)) expectSame(`--surge-shape-corner-${kebab(key)}`, value);
    for (const [key, value] of Object.entries(tokens.ELEVATION)) expectReference(`--surge-elevation-${key}`, value);
    for (const [group, sizes] of Object.entries(tokens.TYPESCALE)) {
        for (const [size, style] of Object.entries(sizes)) {
            const base = `--surge-typescale-${group}-${size}`;
            expectSame(`${base}-size`, style.size);
            expectSame(`${base}-line-height`, style.lineHeight);
            expectSame(`${base}-tracking`, style.tracking);
            expectSame(`${base}-weight`, style.weight);
        }
    }
    for (const [key, value] of Object.entries(tokens.MOTION.duration)) expectSame(`--surge-motion-duration-${kebab(key)}`, value);
    for (const [key, value] of Object.entries(tokens.MOTION.easing)) {
        const name = `--surge-motion-easing-${kebab(key)}`;
        if (String(value).startsWith('var(')) expectReference(name, value);
        else expectSame(name, value);
    }
    for (const [key, value] of Object.entries(tokens.STATE_LAYER)) expectReference(`--surge-state-layer-${key}`, value);
    expectSame('--surge-top-app-bar-height', tokens.LAYOUT.topAppBarHeight);
    expectSame('--surge-touch-target-min', tokens.LAYOUT.touchTargetMin);
    expectSame('--surge-icon-size', tokens.LAYOUT.iconSize);
    expectSame('--surge-top-app-bar-padding', tokens.LAYOUT.topAppBarPadding);
    expectSame('--surge-menu-bar-height', tokens.LAYOUT.menuBarHeight);
    expectSame('--surge-hit-area-inset', tokens.LAYOUT.hitAreaInset);
    for (const [key, value] of Object.entries(tokens.Z_INDEX)) expectSame(`--surge-z-${kebab(key)}`, value);
    for (const role of tokens.COLOR_ROLES) {
        const name = `--surge-color-${role}`;
        if (!declared.has(name)) fail('contract', `tokens.css is missing ${name}`);
        else if (!normalize(declared.get(name)).startsWith(`var(--mdui-color-${role},`)) {
            fail('contract', `${name} must forward to --mdui-color-${role} with a fallback`);
        }
    }
};

/* Check 3 — every --mdui-* the contract references exists in mdui.css. */
const checkMduiTokens = () => {
    const mduiCss = readFileSync(join(GUI_ROOT, 'node_modules/mdui/mdui.css'), 'utf8');
    const contract = readFileSync(join(HERE, 'tokens.css'), 'utf8');
    const available = new Set(mduiCss.match(/--mdui-[a-z0-9-]+/g) || []);
    const used = new Set([...contract.matchAll(/var\((--mdui-[a-z0-9-]+)/g)].map(match => match[1]));
    for (const name of used) {
        if (!available.has(name)) fail('mdui-tokens', `tokens.css references unknown token ${name}`);
    }
};

/* Check 4 — every --surge-* used in src/ is defined by tokens.css. */
const checkConsumers = () => {
    const defined = new Set(parseDeclarations(readFileSync(join(HERE, 'tokens.css'), 'utf8')).keys());
    const missing = new Map();
    for (const file of walk(SRC_ROOT)) {
        if (!/\.(css|js|jsx|mjs)$/.test(file)) continue;
        for (const match of readFileSync(file, 'utf8').matchAll(/var\((--surge-[a-z0-9-]+)/g)) {
            const name = match[1];
            // Skip template-literal fragments such as `var(--surge-color-${role})`: the
            // interpolation is not part of the name, so the match ends with a dash.
            if (name.endsWith('-')) continue;
            if (defined.has(name)) continue;
            if (!missing.has(name)) missing.set(name, new Set());
            missing.get(name).add(relative(GUI_ROOT, file));
        }
    }
    for (const [name, files] of missing) {
        fail('consumers', `${name} is used but not defined in tokens.css (${[...files].join(', ')})`);
    }
};

/* Check 5 — the hand-written CSS files are structurally intact. */
const checkStylesheets = () => {
    // overrides.css is the one file in this folder that is not generated, and the
    // @font-face blocks are the easiest thing to duplicate or truncate by accident
    // when appending to it. Assert the exact expected set instead of a count, so a
    // duplicated block is reported by name.
    const expectedFaces = [
        'Material Icons',
        'Material Icons Round',
        'Material Icons Outlined',
        'Material Icons Sharp',
        'Material Icons Two Tone'
    ];
    for (const file of ['overrides.css', 'tokens.css']) {
        const text = readFileSync(join(HERE, file), 'utf8');
        if (text.trimEnd().endsWith('*/') === false && file === 'overrides.css') {
            // overrides.css must end with the Section 2 comment, not mid-rule.
            fail('stylesheets', `${file} does not end with the expected trailing comment`);
        }
        const open = (text.match(/\{/g) || []).length;
        const close = (text.match(/\}/g) || []).length;
        if (open !== close) fail('stylesheets', `${file} has ${open} '{' but ${close} '}'`);
    }
    const overrides = readFileSync(join(HERE, 'overrides.css'), 'utf8');
    // `font-family: 'X';` inside a @font-face, compared as a multiset.
    const declared = (overrides.match(/@font-face\s*\{\s*font-family:\s*'([^']+)'/g) || [])
        .map(block => /'([^']+)'/.exec(block)[1]);
    for (const family of expectedFaces) {
        const count = declared.filter(name => name === family).length;
        if (count !== 1) fail('stylesheets', `overrides.css declares @font-face '${family}' ${count} times, expected 1`);
    }
    if (/Section 2 — contract-enforced conflicts/.test(overrides) === false) {
        fail('stylesheets', 'overrides.css is missing its "Section 2" contract-conflict notes');
    }
};

/* Check 6 — the runtime registry and the generator read the SAME seed source,
 * and palettes.css declares exactly the ids the runtime knows about.
 *
 * This is the check whose absence shipped the brand-colour bug: the browser
 * bundle's DEFAULT_PALETTE_ID came from md3-palettes.js's own list, while
 * palettes.css was generated from this script's list, and the two disagreed.
 */
const checkRegistry = () => {
    // (a) the JSON is well formed and self-consistent
    const ids = SEEDS.map(entry => entry.id);
    if (new Set(ids).size !== ids.length) fail('registry', 'palette-seeds.json has duplicate ids');
    if (ids.indexOf(DEFAULT_PALETTE) === -1) {
        fail('registry', `palette-seeds.json defaultPalette "${DEFAULT_PALETTE}" is not one of: ${ids.join(', ')}`);
    }
    for (const entry of SEEDS) {
        if (!/^#[0-9a-f]{6}$/i.test(entry.seed)) fail('registry', `${entry.id}: seed "${entry.seed}" is not #rrggbb`);
        if (!entry.label || !entry.note) fail('registry', `${entry.id}: label and note are required`);
        if (entry.accent !== null && typeof entry.accent !== 'string') {
            fail('registry', `${entry.id}: accent must be a string or null`);
        }
    }

    // (b) the browser registry is not a second copy of the seed data
    const registry = readFileSync(join(HERE, 'md3-palettes.js'), 'utf8');
    if (/const PALETTE_SEEDS\s*=\s*\[/.test(registry)) {
        fail('registry', 'md3-palettes.js declares its own PALETTE_SEEDS array again — it must import palette-seeds.json');
    }
    if (!registry.includes("from './palette-seeds.json'")) {
        fail('registry', 'md3-palettes.js does not import ./palette-seeds.json');
    }

    // (c) the generated CSS declares exactly those ids, and no others
    const cssIds = [...readFileSync(join(HERE, 'palettes.css'), 'utf8')
        .matchAll(/html\[data-surge-palette="([a-z0-9-]+)"\]/g)].map(match => match[1]);
    for (const id of ids) {
        if (cssIds.indexOf(id) === -1) fail('registry', `palettes.css has no block for palette "${id}"`);
    }
    for (const id of cssIds) {
        if (ids.indexOf(id) === -1) {
            fail('registry', `palettes.css declares "${id}" which is not in palette-seeds.json — regenerate`);
        }
    }
    // The default must be reachable at runtime, which is what actually broke.
    if (cssIds.indexOf(DEFAULT_PALETTE) === -1) {
        fail('registry', `the default palette "${DEFAULT_PALETTE}" has no CSS block, so it can never be applied`);
    }

    // (d) every seed that claims a legacy accent really matches ACCENT_SEED_COLORS,
    // and vice versa. This is what keeps the legacy accent picker and the palette
    // picker the same choice instead of two competing ones.
    const themes = readFileSync(join(SRC_ROOT, 'lib/themes/index.js'), 'utf8');
    const accentBlock = /const ACCENT_SEED_COLORS = \{([\s\S]*?)\};/.exec(themes);
    if (!accentBlock) {
        fail('registry', 'could not locate ACCENT_SEED_COLORS in src/lib/themes/index.js');
        return;
    }
    const accents = {};
    for (const match of accentBlock[1].matchAll(/\[ACCENT_([A-Z]+)\]:\s*'(#[0-9a-f]{6})'/gi)) {
        accents[match[1].toLowerCase()] = match[2].toLowerCase();
    }
    for (const entry of SEEDS) {
        if (!entry.accent) continue;
        const actual = accents[entry.accent];
        if (!actual) fail('registry', `${entry.id}: accent "${entry.accent}" does not exist in ACCENT_SEED_COLORS`);
        else if (actual !== entry.seed.toLowerCase()) {
            fail('registry', `${entry.id}: seed ${entry.seed} != ACCENT_SEED_COLORS.${entry.accent} ${actual}`);
        }
    }
    for (const [accent, hex] of Object.entries(accents)) {
        const match = SEEDS.find(entry => entry.seed.toLowerCase() === hex);
        if (!match) fail('registry', `ACCENT_SEED_COLORS.${accent} (${hex}) has no palette in palette-seeds.json`);
        else if (match.accent !== accent) {
            fail('registry', `ACCENT_SEED_COLORS.${accent} maps to palette "${match.id}" which claims accent "${match.accent}"`);
        }
    }
};

/* Check 7 — the generated cascade behaves in both light and dark, in all three
 * mdui modes. These are invariants that are invisible in a diff and were both
 * broken at least once during development, so they are asserted structurally
 * rather than eyeballed.
 */
const checkCascade = () => {
    const css = readFileSync(join(HERE, 'palettes.css'), 'utf8');
    // Strip comments first: a /* ... */ block at the top of the file otherwise
    // becomes part of the first "selector" and hides every real one.
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
    // Line-based, not a global regex: a `[^{]*?{` pattern happily starts on a
    // declaration line and runs across newlines until the next brace, swallowing
    // every selector in between.
    const selectors = bare.split('\n')
        .map(line => line.trim())
        .filter(line => line.endsWith('{'))
        .map(line => line.slice(0, -1).trim())
        .filter(line => line.length > 0 && !line.startsWith('--'));

    // (a) Every palette must declare resolved roles, otherwise mdui's injected
    // .mdui-custom-color-scheme-* (0,1,0) wins the tie and the palette is ignored.
    // Match EXACTLY (not startsWith): the default palette's dark overrides share
    // its prefix and would otherwise inflate the count. Each palette contributes
    // two blocks with the same selector — the tone half and the resolved half.
    const paletteSelector = sel => sel === 'html:root:not([data-surge-palette])' ||
        /^html\[data-surge-palette="[a-z0-9-]+"\]$/.test(sel);
    const resolvedBlocks = selectors.filter(paletteSelector);
    if (resolvedBlocks.length !== (SEEDS.length + 1) * 2) {
        fail('cascade', `expected ${(SEEDS.length + 1) * 2} palette blocks (tones + resolved), found ${resolvedBlocks.length}`);
    }
    for (const role of ROLE_ORDER) {
        const declared = [...bare.matchAll(new RegExp(`--mdui-color-${role}:\\s*var\\(--mdui-color-${role}-(light|dark)\\)`, 'g'))].length;
        if (declared === 0) {
            fail('cascade', `--mdui-color-${role} is never resolved explicitly — mdui's injected scheme would win`);
        }
    }

    // (b) .mdui-theme-auto must appear ONLY inside a
    // @media (prefers-color-scheme: dark) block. Outside one it is a (0,2,1) rule
    // that outranks the light half and forces dark on every system.
    const mediaBlocks = [...bare.matchAll(/@media \(prefers-color-scheme: dark\) \{([\s\S]*?)\n\}/g)]
        .map(match => match[1]).join('\n');
    const autoTotal = (bare.match(/\.mdui-theme-auto/g) || []).length;
    const autoInMedia = (mediaBlocks.match(/\.mdui-theme-auto/g) || []).length;
    if (autoTotal !== autoInMedia) {
        fail('cascade', `${autoTotal - autoInMedia} .mdui-theme-auto selector(s) sit outside a prefers-color-scheme media query`);
    }
    if (autoTotal !== SEEDS.length + 1) {
        fail('cascade', `expected ${SEEDS.length + 1} .mdui-theme-auto overrides, found ${autoTotal}`);
    }

    // (c) one .mdui-theme-dark override per palette plus the default
    const darkTotal = (bare.match(/\.mdui-theme-dark/g) || []).length;
    if (darkTotal !== SEEDS.length + 1) {
        fail('cascade', `expected ${SEEDS.length + 1} .mdui-theme-dark overrides, found ${darkTotal}`);
    }

    // (d) the dark override must outrank the light one it overrides
    for (const entry of SEEDS) {
        const lightSel = `html[data-surge-palette="${entry.id}"]`;
        if (!bare.includes(`${lightSel}.mdui-theme-dark {`)) {
            fail('cascade', `${entry.id}: dark override must be "${lightSel}.mdui-theme-dark" so it outranks the light rule`);
        }
    }
};

/* CLI */
const main = async () => {
    const mode = process.argv[2] || '';
    if (mode === '--emit') return process.stdout.write(emitPalettesCss());
    if (mode === '--write') {
        writeFileSync(join(HERE, 'palettes.css'), emitPalettesCss());
        return process.stdout.write(`palettes.css regenerated from ${SEEDS.length} seed(s), default "${DEFAULT_PALETTE}".\n`);
    }
    // check-cascade.mjs resolves the real CSS cascade (media + specificity + order)
    // for 21 scenarios against a stand-in for setColorScheme()'s injected layer. It
    // is the only check that can catch "the right value lost the cascade", which is
    // how the brand-colour bug reached production.
    for (const script of ['check-cascade.mjs', 'check-a11y.mjs']) {
        const result = spawnSync(process.execPath, [join(HERE, script)], {encoding: 'utf8'});
        if (result.status === 0) continue;
        const category = script.replace(/^check-|\.mjs$/g, '');
        const lines = (result.stdout || '').trim().split('\n').filter(line => line.trim());
        if (lines.length === 0 && result.stderr && result.stderr.trim()) {
            // A crash (not a reported problem) — surface it rather than passing silently.
            fail(category, result.stderr.trim().split('\n').find(line => line.trim()) || 'checker crashed');
        }
        for (const line of lines) fail(category, line.replace(/^\[[a-z-]+\]\s*/, ''));
    }

    await checkContract();
    checkPalettes();
    checkMduiTokens();
    checkConsumers();
    checkStylesheets();
    checkRegistry();
    checkCascade();
    if (problems.length === 0) {
        return process.stdout.write(
            `mdui theme contract OK — ${SEEDS.length} palettes, ` +
            `${SEEDS.length * ROLE_ORDER.length * 2} colour tokens, default "${DEFAULT_PALETTE}"\n`
        );
    }
    for (const problem of problems) process.stdout.write(`[${problem.category}] ${problem.message}\n`);
    process.stdout.write(`${problems.length} problem(s) found\n`);
    process.exitCode = 1;
};

main().catch(error => {
    process.stderr.write(`${error && error.stack ? error.stack : error}\n`);
    process.exitCode = 1;
});
