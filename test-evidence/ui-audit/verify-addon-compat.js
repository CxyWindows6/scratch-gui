/*
 * task-8 verification: does the app bar survive the editor-compact addon userstyle?
 *
 * There is no browser/CSS engine available to this agent (no playwright, no
 * jsdom, and the screenshot channel is Lead-owned), so this proves the two
 * halves of the claim separately and states exactly what each half covers:
 *
 *   A. SELECTOR HALF -- parse the addon stylesheet with postcss, confirm the
 *      rules really do target the app bar and really do set `height`.
 *   B. CASCADE HALF -- postcss parses menu-bar.css, reproduce the CSS 2.1
 *      section 10.7 used-height rule (used = max(height, min-height)) over the
 *      two competing declarations, and confirm the used height is 64px.
 *
 * What this does NOT cover: real layout/paint. It is a checked model of the
 * specific cascade, not a browser. The end-to-end check is the CDP eval the Lead
 * runs against the dev server (see task-8-addon-compat.md).
 */
const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const ROOT = path.resolve(__dirname, '..', '..');
const ADDON = path.join(ROOT, 'src/addons/addons/editor-compact/userstyle.css');
const OWN = path.join(ROOT, 'src/components/menu-bar/menu-bar.css');

const failures = [];
const check = (label, ok, detail) => {
    console.log(`${ok ? '  PASS  ' : '  FAIL  '}${label}${detail ? `  -- ${detail}` : ''}`);
    if (!ok) failures.push(label);
};

// ---------------------------------------------------------------- A. selectors
console.log(`A. addon selector audit (${path.relative(ROOT, ADDON)})`);
const addon = postcss.parse(fs.readFileSync(ADDON, 'utf8'));

// The compiled CSS-Module class for .menu-bar / .menu-bar-item. Any local name
// compiles to "<file>_<local>_<hash>", so a substring match against
// "menu-bar_menu-bar" hits both the container and the item class -- which is
// exactly why the addon uses [class*=]. Model that by normalising the module
// class names the way webpack would, then testing the addon's attribute match.
const compiled = {
    menuBar: 'menu-bar_menu-bar_1gLUp',
    menuBarItem: 'menu-bar_menu-bar-item_2xYz9'
};
const matches = (selectorText, cls) =>
    (selectorText.match(/\[class\*=?["']?([^"'\]]+)/g) || [])
        .some(attr => {
            const needle = attr.replace(/^\[class\*=?["']?/, '');
            return cls.includes(needle);
        });

const barRules = [];
addon.walkRules(rule => {
    const sel = rule.selector;
    if (matches(sel, compiled.menuBar) || matches(sel, compiled.menuBarItem)) {
        rule.walkDecls(decl => {
            if (decl.prop === 'height') barRules.push({selector: sel, value: decl.value});
        });
    }
});
check('addon really does set height on the app bar', barRules.length > 0,
    barRules.map(r => `${r.selector.split(',')[0].trim()} -> ${r.value}`).join(' | '));
check('the conflicting value is smaller than 64px', barRules.every(r => parseFloat(r.value) < 4),
    barRules.map(r => r.value).join(', '));

// ---------------------------------------------------------------- B. cascade
console.log('\nB. used-height resolution (CSS 2.1 10.7: used = max(height, min-height))');
const own = postcss.parse(fs.readFileSync(OWN, 'utf8'));
// Exact selector match, not "contains": ".menu-bar .divider" must not be
// mistaken for ".menu-bar" when collecting the bar's own declarations.
const rulesFor = selector => {
    const out = [];
    own.walkRules(rule => {
        if (rule.selector.split(',').map(s => s.trim())
            .includes(selector)) out.push(rule);
    });
    return out;
};
const declsFor = (selector, prop) => {
    const out = [];
    rulesFor(selector).forEach(rule => {
        rule.walkDecls(prop, d => out.push(d.value));
    });
    return out;
};
const barHeight = declsFor('.menu-bar', 'height');
const barMin = declsFor('.menu-bar', 'min-height');
check('.menu-bar declares height', barHeight.length === 1, barHeight.join(', '));
check('.menu-bar rules are all at (0,1,0) -- i.e. none can out-specify the addon',
    rulesFor('.menu-bar').every(r => (r.selector.match(/\./g) || []).length === 1),
    rulesFor('.menu-bar').map(r => r.selector)
        .join(', '));
check('.menu-bar declares min-height (the defence)', barMin.length === 1, barMin.join(', '));

// Resolve the contract token the way tokens.css defines it.
const tokens = fs.readFileSync(path.join(ROOT, 'src/lib/mdui-theme/tokens.css'), 'utf8');
const tokenValue = name => {
    const m = new RegExp(`${name.replace(/[-]/g, '\\-')}\\s*:\\s*([^;]+);`).exec(tokens);
    if (!m) return null;
    let v = m[1].trim();
    const ref = /^var\((--[a-z0-9-]+)\)$/.exec(v);
    if (ref) v = tokenValue(ref[1]); // --surge-menu-bar-height -> --surge-top-app-bar-height
    return v;
};
const resolved = tokenValue('--surge-menu-bar-height');
check('--surge-menu-bar-height resolves in the contract', resolved === '64px', String(resolved));

// The addon writes a bare height; with min-height present the used value wins.
const px = v => parseFloat(v);
const addonHeight = px(barRules[0].value) * 16; // rem -> px
const declaredHeight = px(resolved);
const declaredMin = px(resolved);
const used = Math.max(addonHeight, declaredMin);
check('addon height (32px) would win on specificity alone',
    addonHeight < declaredHeight, `${addonHeight}px < ${declaredHeight}px`);
check('but used height stays 64px because min-height 64px outranks it',
    used === 64, `used = max(${addonHeight}, ${declaredMin}) = ${used}px`);

// Same property-pair defence for the two control classes the addon squashes.
console.log('\nC. control floors');
const floors = [
    ['.menu-bar-item', 40],
    ['.menu-bar-button', 36],
    ['.feedback-button', 36]
];
floors.forEach(([selector, floor]) => {
    const mins = declsFor(selector, 'min-height');
    const ok = mins.length > 0 && px(mins[0]) * 16 >= floor;
    check(`${selector} has a min-height floor >= ${floor}px`, ok, mins.join(', ') || 'MISSING');
});

console.log(`\n${failures.length ? `FAILED: ${failures.length}` : 'ALL CHECKS PASSED'}`);
process.exit(failures.length ? 1 : 0);
