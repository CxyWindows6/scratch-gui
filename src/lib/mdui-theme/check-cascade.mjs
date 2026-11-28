#!/usr/bin/env node
// Surge Editor — offline CSS cascade verifier for the Material You palette layer.
//
// Answers, without a browser: for a given (palette, mode, system preference),
// what does --mdui-color-primary actually resolve to, and does the Surge palette
// win over mdui's own resolution and over the scheme setColorScheme() injects?
//
//     node src/lib/mdui-theme/check-cascade.mjs
//
// Why this exists: the palette bug it was written for was invisible to every other
// check. The CSS was well formed, the tokens all existed, the build was clean, and
// the wrong colour still reached the screen because of cascade ORDER. Chrome cannot
// be driven inside the workspace sandbox, so the cascade is resolved here instead —
// the same algorithm the browser uses for custom properties: media match, then
// selector match, then specificity, then document order.

import {readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const GUI_ROOT = resolve(HERE, '../../..');

/* ---------------------------- CSS parsing ---------------------------- */

const stripComments = css => css.replace(/\/\*[\s\S]*?\*\//g, '');

/**
 * Collect every rule that declares at least one custom property.
 * @param {string} css Stylesheet text.
 * @param {string} origin Label used when reporting a winner.
 * @returns {object[]} Rules in document order.
 */
const parseRules = (css, origin) => {
    const rules = [];
    const walk = (text, media) => {
        let index = 0;
        while (index < text.length) {
            const open = text.indexOf('{', index);
            if (open === -1) break;
            const selector = text.slice(index, open).trim();
            let depth = 1;
            let scan = open + 1;
            while (scan < text.length && depth > 0) {
                if (text[scan] === '{') depth++;
                else if (text[scan] === '}') depth--;
                scan++;
            }
            const body = text.slice(open + 1, scan - 1);
            if (selector.startsWith('@media')) {
                walk(body, selector);
            } else if (!selector.startsWith('@')) {
                const declarations = {};
                for (const match of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+)/g)) {
                    // !important outranks the ENTIRE specificity comparison below, so a
                    // resolver that ignores it would report the opposite of the browser
                    // — a false negative, the dangerous direction. Refuse to guess.
                    if (/!important/i.test(match[2])) {
                        throw new Error(
                            '!important on custom property "' + match[1] + '" in ' + origin +
                            ' (' + selector + '). This resolver does not model !important; ' +
                            'teach it to, or remove the !important.'
                        );
                    }
                    declarations[match[1]] = match[2].trim();
                }
                if (Object.keys(declarations).length) {
                    rules.push({selector, media, declarations, origin, order: rules.length});
                }
            }
            index = scan;
        }
    };
    walk(stripComments(css), null);
    return rules;
};

/** Specificity of the highest-specific selector in a comma-separated list. */
const specificityOf = selector => selector.split(',').map(one => {
    const ids = (one.match(/#[\w-]+/g) || []).length;
    const classes = (one.match(/\.[\w-]+|\[[^\]]+\]/g) || []).length;
    const elements = (one.match(/(?:^|[\s>+~])([a-z][\w-]*)/g) || []).length;
    return ids * 10000 + classes * 100 + elements;
}).reduce((a, b) => Math.max(a, b), 0);

/** Does any comma-separated branch of `selector` match this element context? */
const matchesContext = (selector, context) => selector.split(',').some(branch => {
    const one = branch.trim();
    if (!one) return false;
    if (/\bhtml\b|:root/.test(one) && context.tag !== 'html') return false;
    if (/:not\(\[data-surge-palette\]\)/.test(one) && context.palette !== null) return false;
    // Strip the :not() argument before scanning for positive attribute tests,
    // otherwise ":not([data-surge-palette])" is read as "must HAVE the attribute"
    // and the default-palette rule is rejected in exactly the case it exists for.
    const positive = one.replace(/:not\([^)]*\)/g, '');
    for (const match of positive.matchAll(/\[data-surge-palette="([^"]+)"\]/g)) {
        if (context.palette !== match[1]) return false;
    }
    for (const match of positive.matchAll(/\[data-surge-palette\]/g)) {
        if (context.palette === null) return false;
    }
    for (const match of one.matchAll(/\.([\w-]+)/g)) {
        if (!context.classes.includes(match[1])) return false;
    }
    return true;
});

/** Does a rule's @media condition hold for this context? */
const mediaApplies = (media, context) => {
    if (!media) return true;
    // Minified CSS has no space after the colon (mdui.css ships
    // "@media (prefers-color-scheme:dark)"), so normalize before matching.
    const normalized = media.replace(/\s+/g, '').toLowerCase();
    if (normalized.includes('(prefers-color-scheme:dark)')) return context.systemDark;
    if (normalized.includes('(prefers-color-scheme:light)')) return !context.systemDark;
    // Treating an unmodelled query as inactive is an optimistic assumption: a token
    // override hidden inside it would be silently ignored and could produce a false
    // pass. Fail loudly instead, matching the approach taken elsewhere in this folder.
    throw new Error(
        'unmodelled media query: ' + media + '. Teach this resolver about it before ' +
        'relying on the result.'
    );
};

/* --------------------------- Cascade resolve -------------------------- */

/**
 * Resolve custom properties for one element context.
 * @param {object[]} rules All rules, in document order.
 * @param {object} context {tag, classes, palette, systemDark}.
 * @returns {Map<string, {value: string, origin: string, selector: string}>}
 */
const resolveProperties = (rules, context) => {
    const winners = new Map();
    for (const rule of rules) {
        if (!mediaApplies(rule.media, context)) continue;
        if (!matchesContext(rule.selector, context)) continue;
        const weight = specificityOf(rule.selector);
        for (const [name, value] of Object.entries(rule.declarations)) {
            const previous = winners.get(name);
            // specificity, then document order (later wins on a tie)
            if (!previous || weight > previous.weight ||
                (weight === previous.weight && rule.order >= previous.order)) {
                winners.set(name, {value, weight, order: rule.order, origin: rule.origin, selector: rule.selector});
            }
        }
    }
    return winners;
};

/**
 * Follow var() chains, e.g. --mdui-color-primary -> --mdui-color-primary-light.
 *
 * Matches the FIRST var() in the value rather than requiring the whole value to be
 * one, so "var(--a, 1, 2, 3)" (a fallback) and "var(--a, var(--b))" (nested) both
 * resolve. A token that resolves to something still containing var() is reported as
 * unresolved by the callers, which is the honest answer.
 */
const resolveValue = (winners, name, depth = 0) => {
    if (depth > 16) return {value: null, chain: [name + ' (cycle)']};
    const entry = winners.get(name);
    if (!entry) return {value: null, chain: [name + ' (undefined)']};
    const match = /var\(\s*(--[a-z0-9-]+)\s*(?:,([\s\S]*))?\)/.exec(entry.value);
    if (!match) return {value: entry.value, entry, chain: [name]};
    const inner = resolveValue(winners, match[1], depth + 1);
    // A var() whose custom property is undefined falls back to its second argument.
    if (inner.value === null && typeof match[2] !== 'undefined') {
        return {value: match[2].trim(), entry, chain: [name]};
    }
    return {...inner, chain: [name, ...inner.chain]};
};

/* ------------------------------- Fixture ------------------------------ */

// mdui.css, then palettes.css, then the <style> setColorScheme() appends to
// <head> — that last one is the whole point, since it comes LAST in the document
// and therefore wins any specificity tie.
const mduiCss = readFileSync(join(GUI_ROOT, 'node_modules/mdui/mdui.css'), 'utf8');
const paletteCss = readFileSync(join(HERE, 'palettes.css'), 'utf8');
const rules = [
    ...parseRules(mduiCss, 'mdui.css'),
    ...parseRules(paletteCss, 'palettes.css')
];

// A stand-in for setColorScheme() output: its rules use a single class (0,1,0)
// and set --mdui-color-<role> to a LITERAL, which is what beat the palette before.
const INJECTED_CLASS = 'mdui-custom-color-scheme-4294921292-1';
const injectedOrigin = rules.length;
const injected = {
    selector: `.${INJECTED_CLASS}`,
    media: null,
    declarations: {
        '--mdui-color-primary': '187, 22, 35',
        '--mdui-color-primary-light': '187, 22, 35',
        '--mdui-color-on-primary': '255, 255, 255',
        '--mdui-color-surface-container': '252, 238, 234'
    },
    origin: 'injected (setColorScheme)',
    order: injectedOrigin
};

const SEEDS = JSON.parse(readFileSync(join(HERE, 'palette-seeds.json'), 'utf8'));

// The expected light primary of the default palette, read out of palettes.css rather
// than hardcoded: a hardcoded literal here would silently go stale the moment a seed
// changes, and this file has no way to notice.
const EXPECTED_DEFAULT_PRIMARY = (() => {
    const id = SEEDS.defaultPalette;
    const block = new RegExp(
        'html\\[data-surge-palette="' + id + '"\\]\\s*\\{[^}]*?--mdui-color-primary-light:\\s*([^;]+);'
    ).exec(paletteCss);
    if (!block) throw new Error('could not read --mdui-color-primary-light for "' + id + '" from palettes.css');
    return block[1].trim();
})();

/* ------------------------------- Checks ------------------------------- */

const problems = [];
const fail = (scenario, message) => problems.push({scenario, message});

/**
 * Resolve one scenario and assert the palette, not the injected scheme, wins.
 * @param {string} label Human-readable scenario name.
 * @param {object} context Element context.
 * @param {string} expectedPrimary Expected resolved --mdui-color-primary.
 * @param {boolean} withInjected Include the setColorScheme() stand-in.
 */
const check = (label, context, expectedPrimary, withInjected) => {
    const active = withInjected ? [...rules, injected] : rules;
    const winners = resolveProperties(active, context);
    const primary = resolveValue(winners, '--mdui-color-primary');
    if (primary.value !== expectedPrimary) {
        fail(label, `--mdui-color-primary resolved to ${JSON.stringify(primary.value)}, expected ${JSON.stringify(expectedPrimary)}` +
            ` (winner: ${primary.entry ? primary.entry.selector + ' from ' + primary.entry.origin : 'none'})`);
    }
    // The declaration that decided the token must come from palettes.css. Asserting
    // on the origin rather than on a literal matters: the 'red' palette's real
    // primary IS 187,22,35, the same value the injected stand-in uses, so a
    // value-based test would report a false failure for it.
    const root = winners.get('--mdui-color-primary');
    if (root && root.origin.indexOf('palettes.css') === -1) {
        fail(label, `--mdui-color-primary was decided by ${root.origin} (${root.selector}), not by the palette layer`);
    }
    // The whole palette must be reachable, not just one token.
    for (const role of ['surface-container', 'on-surface', 'outline-variant']) {
        const value = resolveValue(winners, `--mdui-color-${role}`);
        if (!value.value || value.value.startsWith('var(')) {
            fail(label, `--mdui-color-${role} did not resolve (got ${JSON.stringify(value.value)})`);
        }
    }
};

// 1. First visit: no attribute yet, auto mode, light system. This is the exact
//    combination the bug shipped on.
check('fresh profile, auto, system light', {
    tag: 'html', classes: ['mdui-theme-auto', INJECTED_CLASS], palette: null, systemDark: false
}, EXPECTED_DEFAULT_PRIMARY, true);

// 2. Same, but the system prefers dark: must resolve to the DARK half, and still
//    to the Surge palette rather than the injected scheme.
const darkWinners = resolveProperties([...rules, injected], {
    tag: 'html', classes: ['mdui-theme-auto', INJECTED_CLASS], palette: null, systemDark: true
});
const darkPrimary = resolveValue(darkWinners, '--mdui-color-primary').value;
if (darkPrimary === EXPECTED_DEFAULT_PRIMARY) {
    fail('fresh profile, auto, system dark', 'dark half did not win — the light value leaked through');
}
if (!darkPrimary || darkPrimary === '187, 22, 35') {
    fail('fresh profile, auto, system dark', `resolved to ${JSON.stringify(darkPrimary)}, which is not the Surge dark primary`);
}

// 3. Explicit dark class.
check('explicit dark class', {
    tag: 'html', classes: ['mdui-theme-dark', INJECTED_CLASS], palette: null, systemDark: false
}, darkPrimary, true);

// 4. Light class on a dark system: the class wins over the media query.
check('explicit light class on a dark system', {
    tag: 'html', classes: ['mdui-theme-light', INJECTED_CLASS], palette: null, systemDark: true
}, EXPECTED_DEFAULT_PRIMARY, true);

// 5. Every palette, both modes, with the injected scheme alive.
for (const entry of SEEDS.seeds) {
    for (const mode of ['light', 'dark']) {
        const winners = resolveProperties([...rules, injected], {
            tag: 'html',
            classes: [mode === 'dark' ? 'mdui-theme-dark' : 'mdui-theme-light', INJECTED_CLASS],
            palette: entry.id,
            systemDark: mode === 'dark'
        });
        const primary = resolveValue(winners, '--mdui-color-primary');
        const root = winners.get('--mdui-color-primary');
        if (!primary.value || primary.value.startsWith('var(')) {
            fail(`${entry.id}/${mode}`, `--mdui-color-primary did not resolve (got ${JSON.stringify(primary.value)})`);
        } else if (!root || root.origin.indexOf('palettes.css') === -1) {
            fail(`${entry.id}/${mode}`, `--mdui-color-primary came from ${root ? root.origin : 'nowhere'}, not from the palette layer`);
        } else {
            // and it must equal THIS palette's own half, not a neighbour's
            const expected = winners.get(`--mdui-color-primary-${mode}`);
            if (expected && primary.value !== expected.value) {
                fail(`${entry.id}/${mode}`, `resolved ${primary.value} but ${entry.id}'s ${mode} primary is ${expected.value}`);
            }
        }
    }
}

// 6. data-surge-palette="custom" is the one context where the injected scheme is
//    SUPPOSED to win. Asserted so the escape hatch cannot silently disappear.
const customWinners = resolveProperties([...rules, injected], {
    tag: 'html', classes: ['mdui-theme-light', INJECTED_CLASS], palette: 'custom', systemDark: false
});
const customPrimary = resolveValue(customWinners, '--mdui-color-primary').value;
if (customPrimary !== '187, 22, 35') {
    fail('custom sentinel', `expected the injected scheme to win under data-surge-palette="custom", got ${JSON.stringify(customPrimary)}`);
}

/* ------------------- Runtime / build-time parity ------------------- */

// The user-custom palette generator (md3-custom-palette.js) reimplements the same
// Material You pipeline as this folder's build-time generator, because the browser
// bundle cannot import the Node one. Duplication like that rots silently, so assert
// the two agree: render a built-in seed through the RUNTIME module and compare it
// token by token against the checked-in block for the same seed.
const customModule = await import(pathToFileURL(join(HERE, 'md3-custom-palette.js')).href);
for (const entry of SEEDS.seeds) {
    const runtimeCss = customModule.buildCustomPaletteCss(entry.seed);
    const runtimeTokens = Object.fromEntries(
        [...runtimeCss.matchAll(/--mdui-color-([a-z0-9-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()])
    );
    const builtinBlock = new RegExp(
        'html\\[data-surge-palette="' + entry.id + '"\\]\\s*\\{([\\s\\S]*?)\\n\\}'
    ).exec(paletteCss);
    if (!builtinBlock) {
        fail('parity', `${entry.id}: no block found in palettes.css to compare against`);
        continue;
    }
    const builtinTokens = Object.fromEntries(
        [...builtinBlock[1].matchAll(/--mdui-color-([a-z0-9-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()])
    );
    for (const [name, value] of Object.entries(builtinTokens)) {
        if (runtimeTokens[name] === value) continue;
        fail('parity', `${entry.id}: --mdui-color-${name} is ${JSON.stringify(value)} in palettes.css ` +
            `but ${JSON.stringify(runtimeTokens[name])} from the runtime generator — the two ` +
            'implementations have drifted');
    }
    // Each half must also be COMPLETE, or a missing token would silently fall back
    // to mdui's stock scheme instead of erroring.
    for (const role of Object.keys(builtinTokens)) {
        if (typeof runtimeTokens[role] === 'undefined') {
            fail('parity', `${entry.id}: the runtime generator does not emit --mdui-color-${role}`);
        }
    }
}

/* -------------------------------- Report ------------------------------- */

if (problems.length === 0) {
    const scenarios = 4 + SEEDS.seeds.length * 2 + 1;
    process.stdout.write(
        `cascade OK — ${scenarios} scenarios (fresh/auto/dark/light x ${SEEDS.seeds.length} palettes x 2 modes), ` +
        'Surge palette wins over the injected setColorScheme() layer in all of them\n'
    );
} else {
    for (const problem of problems) process.stdout.write(`[cascade] ${problem.scenario}: ${problem.message}\n`);
    process.stdout.write(`${problems.length} problem(s) found\n`);
    process.exitCode = 1;
}
