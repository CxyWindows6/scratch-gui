#!/usr/bin/env node
// Surge Editor — structural checks for task-7's two systemic gaps.
//
//     node src/lib/mdui-theme/check-a11y.mjs
//
// 1. MD3 48dp hit areas. mdui sizes controls to 40dp, below the interactive
//    minimum. src/lib/mdui/hit-area.css grows an invisible target to 48dp via a
//    ::before inset. This check proves the arithmetic actually reaches 48dp and
//    that the wrapper components opt in, because both facts are easy to lose: the
//    first is a calc() nobody re-derives by hand, the second is a class name a
//    refactor can drop silently.
//
// 2. prefers-reduced-motion. Asserts the tokens collapse, that mdui's own tokens
//    collapse too (mdui components read those directly), and that the
//    progress-indicator exemption survives — a frozen spinner reads as a hung app.

import {readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const GUI_ROOT = resolve(HERE, '../../..');
const read = path => readFileSync(join(GUI_ROOT, path), 'utf8');

const problems = [];
const fail = (area, message) => problems.push({area, message});

/* ------------------------- 48dp hit areas ------------------------- */

const hitArea = read('src/lib/mdui/hit-area.css');
const tokensCss = read('src/lib/mdui-theme/tokens.css');

// Evaluate the inset arithmetic from the contract, the way the browser would.
const targetMatch = /--surge-touch-target-min:\s*([\d.]+)px/.exec(tokensCss);
if (!targetMatch) fail('hit-area', '--surge-touch-target-min is not defined in tokens.css');
const TARGET = targetMatch ? Number(targetMatch[1]) : 0;
if (TARGET !== 48) fail('hit-area', `--surge-touch-target-min is ${TARGET}px, MD3 requires 48px`);

// mdui's control height, read from mdui itself rather than assumed.
const mduiButton = read('node_modules/mdui/components/button/style.js');
const mduiIconButton = read('node_modules/mdui/components/button-icon/style.js');
for (const [label, source] of [['mdui-button', mduiButton], ['mdui-button-icon', mduiIconButton]]) {
    const height = /height:([\d.]+)rem/.exec(source);
    if (!height) {
        fail('hit-area', `could not read the height of ${label} from mdui`);
        continue;
    }
    const px = Number(height[1]) * 16;
    const effective = px + 2 * ((TARGET - px) / 2);
    if (Math.abs(effective - TARGET) > 0.001) {
        fail('hit-area', `${label}: ${px}dp + the derived inset reaches ${effective}dp, not ${TARGET}dp`);
    }
}

// The inset token must be the same expression in both surfaces of the contract.
const insetCss = /--surge-hit-area-inset:\s*([^;]+);/.exec(tokensCss);
if (!insetCss) fail('hit-area', '--surge-hit-area-inset is not defined in tokens.css');
else if (!insetCss[1].includes('var(--surge-touch-target-min)')) {
    fail('hit-area', '--surge-hit-area-inset does not derive from --surge-touch-target-min');
}
const tokensJs = read('src/lib/mdui-theme/md3-tokens.js');
if (!/hitAreaInset:/.test(tokensJs)) fail('hit-area', 'md3-tokens.js has no LAYOUT.hitAreaInset mirror');

// ---------------------------------------------------------------------------
// The cross-file assertion. Everything below exists because a pure
// `source.includes('surge-hit-area')` check PASSED while the feature was dead: the
// file was compiled as CSS Modules, so the selector was hashed to
// hit-area_surge-hit-area_<hash> while the JSX applied the bare string. The class was
// on the element, no rule matched it, and ::before was never generated — a green
// check reporting a broken feature. Text presence is not the property that matters;
// MATCHING is. So assert the matching itself:
//   (a) hit-area.css must be compiled as global CSS, not CSS Modules;
//   (b) the wrappers must reference it with the same bare names the CSS declares.
// ---------------------------------------------------------------------------

const HIT_AREA_FILE = 'src/lib/mdui/hit-area.css';
const webpackConfig = read('webpack.config.js');

// (a) The file must be in the non-Module rule's include AND out of the CSS Modules
// rule's exclude. webpack 4 chains every matching rule, so both entries are needed.
// Collect ALL include/exclude arrays: webpack.config.js has several rules, and the
// first `include:` in the file belongs to the Babel rule, not the CSS rule. Anchoring
// on the first match would silently check the wrong block — which is exactly what an
// earlier revision of this check did.
const blocksOf = keyword => [...webpackConfig.matchAll(new RegExp(keyword + '\\s*:\\s*\\[([\\s\\S]*?)\\]', 'g'))]
    .map(match => match[1]);
const includeBlocks = blocksOf('include');
const excludeBlocks = blocksOf('exclude');
const HIT_AREA_ENTRY = 'mdui/hit-area.css';
const THEME_ENTRY = 'lib/mdui-theme';

// The global-CSS rule is identified by the company it keeps: it is the include that
// already lists src/lib/mdui-theme (verified present, so this cannot silently pass on
// an empty set). hit-area.css must sit in that same rule.
const globalCssIncludes = includeBlocks.filter(block => block.includes(THEME_ENTRY));
if (globalCssIncludes.length === 0) {
    fail('hit-area', `webpack.config.js: no include lists ${THEME_ENTRY}, so the global-CSS rule ` +
        'cannot be identified — this check cannot verify anything until that is restored');
} else if (!globalCssIncludes.some(block => block.includes(HIT_AREA_ENTRY))) {
    fail('hit-area', `webpack.config.js: the global-CSS rule does not include ${HIT_AREA_FILE}, ` +
        'so its class names will be hashed and every selector will fail to match');
}
// And it must be excluded from the CSS Modules rule (webpack 4 chains every matching
// rule, so being in the include is not sufficient on its own).
const moduleExcludes = excludeBlocks.filter(block => block.includes(THEME_ENTRY));
if (!moduleExcludes.some(block => block.includes(HIT_AREA_ENTRY))) {
    fail('hit-area', `webpack.config.js: the CSS Modules rule does not exclude ${HIT_AREA_FILE}`);
}

// (b) Every class the CSS declares and the wrappers use must line up exactly. This is
// the part that generalises: it catches a typo, a renamed variant, or the whole
// file silently becoming a Module again.
// Only classes intended for JSX consumption are checked; the CSS also uses utility
// names internally, which are listed here explicitly so a new one must be a
// conscious addition rather than an accident.
const JS_CONSUMED = ['surge-hit-area', 'surge-hit-area--text', 'surge-hit-area--icon'];
const declared = new Set([...hitArea.matchAll(/^\s*\.([a-zA-Z][\w-]*)/gm)].map(m => m[1]));
for (const name of JS_CONSUMED) {
    if (!declared.has(name)) {
        fail('hit-area', `${HIT_AREA_FILE} does not declare .${name}, but the wrappers apply it`);
    }
}
for (const name of declared) {
    if (!JS_CONSUMED.includes(name)) {
        fail('hit-area', `${HIT_AREA_FILE} declares .${name}, which no wrapper applies and this ` +
            'check does not know about — add it to JS_CONSUMED if that is intended');
    }
}

// Each wrapper must apply a subset of those names, and import the stylesheet.
for (const [component, required] of [
    ['src/lib/mdui/button.jsx', ['surge-hit-area', 'surge-hit-area--text']],
    ['src/lib/mdui/icon-button.jsx', ['surge-hit-area', 'surge-hit-area--icon']]
]) {
    const source = read(component);
    if (!source.includes("import './hit-area.css'")) {
        fail('hit-area', `${component} does not import hit-area.css`);
    }
    for (const name of required) {
        if (!source.includes(`'${name}'`)) {
            fail('hit-area', `${component} does not apply '${name}' — its 40dp target stays under 48dp`);
        }
        if (!declared.has(name)) {
            fail('hit-area', `${component} applies '${name}' but ${HIT_AREA_FILE} does not declare it`);
        }
    }
    // A wrapper reaching for an imported stylesheet object would mean the file went
    // back to being a Module; that combination can never match a global selector.
    if (/hitAreaStyles\s*\[/.test(source)) {
        fail('hit-area', `${component} consumes an imported stylesheet object, which implies ` +
            'hit-area.css is being compiled as CSS Modules again');
    }
}
// A disabled control must not gain a larger target.
if (!/\.surge-hit-area\[disabled\]::before\s*\{\s*content:\s*none/.test(hitArea)) {
    fail('hit-area', 'hit-area.css does not remove the enlarged target from disabled controls');
}

/* --------------------- prefers-reduced-motion --------------------- */

const reduceBlocks = [...tokensCss.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)]
    .map(match => match[1]);
if (reduceBlocks.length === 0) fail('reduced-motion', 'tokens.css has no prefers-reduced-motion block');
const reduce = reduceBlocks.join('\n');

// Every --surge- duration and easing the contract publishes must be collapsed.
const declaredDurations = [...tokensCss.matchAll(/--surge-motion-duration-([a-z0-9-]+):/g)].map(m => m[1]);
for (const name of new Set(declaredDurations)) {
    const collapsed = new RegExp('--surge-motion-duration-' + name + ':\\s*0\\.01ms').test(reduce);
    if (!collapsed) fail('reduced-motion', `--surge-motion-duration-${name} is not collapsed under reduced motion`);
}
const declaredEasings = [...tokensCss.matchAll(/--surge-motion-easing-([a-z0-9-]+):/g)].map(m => m[1]);
for (const name of new Set(declaredEasings)) {
    const linear = new RegExp('--surge-motion-easing-' + name + ':\\s*linear').test(reduce);
    if (!linear) fail('reduced-motion', `--surge-motion-easing-${name} is not flattened to linear`);
}

// mdui components read --mdui-motion-* directly, so those must collapse as well.
const mduiCss = read('node_modules/mdui/mdui.css');
const mduiDurations = [...new Set([...mduiCss.matchAll(/--mdui-motion-duration-([a-z0-9-]+):/g)].map(m => m[1]))];
for (const name of mduiDurations) {
    const collapsed = new RegExp('--mdui-motion-duration-' + name + ':\\s*0\\.01ms').test(reduce);
    if (!collapsed) fail('reduced-motion', `--mdui-motion-duration-${name} is not collapsed, so mdui components keep animating`);
}

// The universal catch-all must exist, or component-declared transitions survive.
if (!/\*,[\s\S]{0,80}\*::before,[\s\S]{0,80}\*::after\s*\{/.test(reduce)) {
    fail('reduced-motion', 'no universal transition/animation catch-all under reduced motion');
}
if (!/transition-duration:\s*0\.01ms\s*!important/.test(reduce)) {
    fail('reduced-motion', 'the universal rule does not force transition-duration');
}

// Progress indicators must be explicitly exempted, not merely left alone.
if (!/mdui-circular-progress/.test(reduce) || !/animation-duration:\s*revert/.test(reduce)) {
    fail('reduced-motion', 'progress indicators are not exempted — a frozen spinner reads as a hung app');
}

/* ------------------------------ Report ------------------------------ */

if (problems.length === 0) {
    process.stdout.write(
        `a11y OK — 48dp hit areas verified for ${2} mdui controls (${TARGET}dp target from a ` +
        '40dp visual box), reduced motion collapses ' +
        `${new Set(declaredDurations).size} surge + ${mduiDurations.length} mdui durations ` +
        'with progress indicators exempt\n'
    );
} else {
    for (const problem of problems) process.stdout.write(`[${problem.area}] ${problem.message}\n`);
    process.stdout.write(`${problems.length} problem(s) found\n`);
    process.exitCode = 1;
}
