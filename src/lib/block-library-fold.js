/*
 * Block library fold (ui-rewrite-plan §1.3 stage 2).
 *
 * Below the threshold the classic block library (60px category column + 250px
 * flyout, reserved as one 310px toolbox) collapses to a 52px icon rail. The
 * flyout must still open on category click, but as an anchored overlay above
 * the canvas instead of reserving a permanent 250px strip.
 *
 * Scratch-blocks always reserves toolbox.getWidth() in workspace metrics and
 * positions the flyout at toolboxWidth - flyoutWidth. Folding therefore works
 * in two parts:
 *   1. toolbox.width becomes rail + flyout (302px), so the flyout keeps its
 *      natural 250px and opens at x = 52 (the rail edge);
 *   2. a one-time metrics patch on WorkspaceSvg.getTopLevelWorkspaceMetrics_
 *      reclaims the flyout width for the canvas when this workspace is folded,
 *      leaving only the rail reserved. The flyout overlays the canvas when
 *      open, which is the "anchored floating layer" in the locked spec.
 *
 * Hysteresis prevents threshold flapping while a window is dragged. A fold
 * change performs exactly one workspace.resize() (the plan calls out chained
 * resizes as the historical white-bar cause).
 */

export const BLOCK_LIBRARY_FOLD_ENTER_WIDTH = 1360;
export const BLOCK_LIBRARY_FOLD_EXIT_WIDTH = 1400;
export const BLOCK_LIBRARY_RAIL_WIDTH = 52;

/**
 * @param {number} windowWidth current viewport width in CSS pixels
 * @param {boolean} currentlyFolded current fold state
 * @returns {boolean} the next fold state
 */
export const shouldFoldBlockLibrary = (windowWidth, currentlyFolded) => (
    currentlyFolded ?
        windowWidth < BLOCK_LIBRARY_FOLD_EXIT_WIDTH :
        windowWidth < BLOCK_LIBRARY_FOLD_ENTER_WIDTH
);

const METRICS_PATCH_FLAG = '__surgeBlockLibraryMetricsPatched';

/**
 * Install the metrics patch once per Blockly build.
 * @param {object} ScratchBlocks the injected scratch-blocks namespace
 */
export const installBlockLibraryMetricsPatch = ScratchBlocks => {
    const WorkspaceSvg = ScratchBlocks && ScratchBlocks.WorkspaceSvg;
    if (!WorkspaceSvg || WorkspaceSvg[METRICS_PATCH_FLAG]) {
        return;
    }
    const originalGetMetrics = WorkspaceSvg.getTopLevelWorkspaceMetrics_;
    if (typeof originalGetMetrics !== 'function') {
        return;
    }
    WorkspaceSvg.getTopLevelWorkspaceMetrics_ = function (...args) {
        const metrics = originalGetMetrics.apply(this, args);
        const fold = this.surgeBlockLibraryFold;
        if (metrics && fold) {
            metrics.viewWidth += fold.toolboxWidth - fold.railWidth;
            metrics.absoluteLeft = fold.railWidth;
            metrics.toolboxWidth = fold.railWidth;
        }
        return metrics;
    };
    WorkspaceSvg[METRICS_PATCH_FLAG] = true;
};

/**
 * Apply the fold state to one main workspace. Idempotent; a no-op when the
 * state did not actually change.
 * @param {object} workspace Blockly main workspace (with a toolbox)
 * @param {boolean} folded whether the library collapses to the icon rail
 * @returns {boolean} whether anything changed
 */
export const applyBlockLibraryFold = (workspace, folded) => {
    if (!workspace || !workspace.toolbox_) {
        return false;
    }
    if (typeof workspace.__surgeExpandedToolboxWidth !== 'number') {
        workspace.__surgeExpandedToolboxWidth = workspace.toolbox_.getWidth();
    }
    const flyout = workspace.getFlyout ? workspace.getFlyout() : null;
    const flyoutWidth = flyout && flyout.getWidth ? flyout.getWidth() : 250;
    const expandedWidth = workspace.__surgeExpandedToolboxWidth;
    const foldedWidth = BLOCK_LIBRARY_RAIL_WIDTH + flyoutWidth;
    const currentlyFolded = Boolean(workspace.surgeBlockLibraryFold);

    if (currentlyFolded === folded) {
        // Keep the width in sync even if a resize happened elsewhere.
        workspace.toolbox_.width = folded ? foldedWidth : expandedWidth;
        return false;
    }

    workspace.toolbox_.width = folded ? foldedWidth : expandedWidth;
    workspace.surgeBlockLibraryFold = folded ? {
        toolboxWidth: foldedWidth,
        railWidth: BLOCK_LIBRARY_RAIL_WIDTH
    } : null;

    // Exactly one resize per fold change: recomputes metrics, scrollbars and
    // the flyout position with the new reserved width.
    workspace.resize();
    return true;
};
