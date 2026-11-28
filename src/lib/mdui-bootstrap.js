// Global entry point for the mdui (Material Design 3 / Web Components) UI library.
// Import this module exactly once, before any mdui component is used.
// - mdui/mdui.css : global design tokens & base styles (loaded as plain CSS, not CSS Modules)
// - mdui          : registers every mdui custom element (dev convenience; T2 wrappers will
//                    switch to per-component imports if needed)
// - @material-symbols/font-400/rounded.css : Material Symbols icon font used by <mdui-icon>
// - mdui locale packs: registered with loadLocale so mdui built-in strings follow the app locale
// ORDER IS LOAD-BEARING — do not move these three imports around.
//
// 1. mdui/mdui.css defines the --mdui-* tokens. It resolves --mdui-color-<role>
//    INDIRECTLY, from ".mdui-theme-light,:root { --mdui-color-<role>: var(--mdui-color-<role>-light) }".
// 2. tokens.css maps --mdui-* into the --surge-* app contract.
// 3. palettes.css supplies the Material You values, and re-declares the resolved
//    --mdui-color-<role> names under html[data-surge-palette=...] (specificity
//    0,1,1) so they outrank both mdui's own resolution and the
//    .mdui-custom-color-scheme-* rules that setColorScheme() appends to <head>.
//
// palettes.css is therefore only safe to load AFTER mdui.css. Its advantage is
// specificity rather than document order, so a reordering would not break the
// colours outright — but the pre-JS first paint would fall back to mdui's stock
// purple, which is the exact flash this arrangement exists to prevent.
// check-tokens.mjs (checks 3 and 7) asserts the token names and the cascade.
// See src/lib/mdui-theme/README.md.
import 'mdui/mdui.css';
import './mdui-theme/tokens.css';
import './mdui-theme/palettes.css';
import 'mdui';
import '@material-symbols/font-400/rounded.css';
import {loadLocale} from 'mdui/functions/loadLocale.js';
import * as localeZhCn from 'mdui/locales/zh-cn.js';
import * as localeZhTw from 'mdui/locales/zh-tw.js';

const localizedTemplates = new Map([
    ['zh-cn', localeZhCn],
    ['zh-tw', localeZhTw]
]);
loadLocale(locale => Promise.resolve(localizedTemplates.get(locale)));
