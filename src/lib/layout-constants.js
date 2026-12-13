import keyMirror from 'keymirror';

/**
 * Names for each stage display size. The four-mode stage size switcher was
 * removed in UI rewrite stage 2 (the stage is now fluid), but the enum keys
 * are still part of component contracts consumed by panes that are outside
 * that slice (target pane / sprite info / blocks container). Keep the keys
 * so those components compile; no code resolves a mode from them anymore.
 * @enum {string}
 */
const STAGE_DISPLAY_SIZES = keyMirror({
    large: null,

    small: null,

    constrained: null,

    full: null
});

// zoom level to start with
const BLOCKS_DEFAULT_SCALE = 0.675;

export {
    BLOCKS_DEFAULT_SCALE,
    STAGE_DISPLAY_SIZES
};
