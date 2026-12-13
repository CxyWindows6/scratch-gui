const maxScaleParam = typeof URLSearchParams !== 'undefined' && new URLSearchParams(location.search).get('scale');

/**
 * @typedef {object} StageDimensions
 * @property {int} height - the height to be used for the stage in the current situation.
 * @property {int} width - the width to be used for the stage in the current situation.
 * @property {number} scale - the scale factor from the stage's default size to its current size.
 * @property {int} heightDefault - the height of the stage in its default size.
 * @property {int} widthDefault - the width of the stage in its default size.
 */

const STAGE_DIMENSION_DEFAULTS = {
    // referencing css/units.css,
    // spacingBorderAdjustment = 2 * $full-screen-top-bottom-margin +
    //   2 * $full-screen-border-width
    fullScreenSpacingBorderAdjustment: 8,
    // referencing css/units.css,
    // menuHeightAdjustment = $stage-menu-height
    menuHeightAdjustment: 44,
    // 1px border on each side of the stage (stage.css box-sizing: content-box)
    borderWidth: 2,
    // Do not render more than 2x backing pixels even on higher DPR screens.
    maxDevicePixelRatio: 2
};

const createStageDimensions = customStageSize => ({
    heightDefault: customStageSize.height,
    widthDefault: customStageSize.width,
    height: 0,
    width: 0,
    scale: 0
});

/**
 * Compute the dimensions of the stage when it is presented outside of the
 * editor (player, embed, browser fullscreen): fill the viewport height first,
 * then clamp to the viewport width / optional `scale` URL parameter.
 * @param {{width: number, height: number}} customStageSize Custom stage size
 * @returns {StageDimensions} - an object describing the dimensions of the stage.
 */
const getFullScreenStageDimensions = customStageSize => {
    const stageDimensions = createStageDimensions(customStageSize);

    stageDimensions.height = window.innerHeight -
        STAGE_DIMENSION_DEFAULTS.menuHeightAdjustment -
        STAGE_DIMENSION_DEFAULTS.fullScreenSpacingBorderAdjustment;

    stageDimensions.width = stageDimensions.height * (customStageSize.width / customStageSize.height);

    const maxWidth = maxScaleParam ? (
        Math.min(window.innerWidth, maxScaleParam * customStageSize.width)
    ) : window.innerWidth;
    if (stageDimensions.width > maxWidth) {
        stageDimensions.width = maxWidth;
        stageDimensions.height = stageDimensions.width * (customStageSize.height / customStageSize.width);
    }

    stageDimensions.scale = stageDimensions.width / stageDimensions.widthDefault;

    // Round off dimensions to prevent resampling/blurriness
    stageDimensions.height = Math.round(stageDimensions.height);
    stageDimensions.width = Math.round(stageDimensions.width);

    return stageDimensions;
};

/**
 * Compute the dimensions of the fluid stage inside the editor.
 * The stage fills the available column width and keeps the project's aspect
 * ratio; the caller passes the column width measured from the DOM so the
 * renderer and the monitor overlay always agree with CSS layout.
 * @param {number} availableWidth - width available to the stage, in CSS pixels.
 * @param {{width: number, height: number}} customStageSize Custom stage size
 * @returns {StageDimensions} - an object describing the dimensions of the stage.
 */
const getFluidStageDimensions = (availableWidth, customStageSize) => {
    const stageDimensions = createStageDimensions(customStageSize);

    // The stage element is content-box with a 1px border on each side, so
    // remove the borders from the measured column width.
    const width = Math.max(0, Math.floor((availableWidth || 0) - STAGE_DIMENSION_DEFAULTS.borderWidth));
    stageDimensions.width = width;
    stageDimensions.height = Math.round(width * (customStageSize.height / customStageSize.width));
    stageDimensions.scale = customStageSize.width ? stageDimensions.width / customStageSize.width : 0;

    return stageDimensions;
};

/**
 * Take a pair of sizes for the stage (a target height and width and a default height and width),
 * calculate the ratio between them, and return a CSS transform to scale to that ratio.
 * @param {object} sizeInfo An object containing dimensions of the target and default stage sizes.
 * @param {number} sizeInfo.width The target width
 * @param {number} sizeInfo.height The target height
 * @param {number} sizeInfo.widthDefault The default width
 * @param {number} sizeInfo.heightDefault The default height
 * @returns {object} the CSS transform
 */
const stageSizeToTransform = ({width, height, widthDefault, heightDefault}) => {
    const scaleX = width / widthDefault;
    const scaleY = height / heightDefault;
    if (scaleX === 1 && scaleY === 1) {
        // Do not set a transform if the scale is 1 because
        // it messes up `position: fixed` elements like the context menu.
        return;
    }
    return {transform: `scale(${scaleX},${scaleY})`};
};

/**
 * scratch-render's resize() multiplies the requested size by
 * window.devicePixelRatio. Passing a size pre-adjusted by
 * min(dpr, 2) / dpr caps the canvas backing store at 2x while keeping the
 * same CSS layout size. At the common DPR 1/2 values this is a no-op.
 * @param {number} width - CSS width in pixels.
 * @param {number} height - CSS height in pixels.
 * @returns {{width: number, height: number}} size to pass to renderer.resize()
 */
const getRendererResizeDimensions = (width, height) => {
    const pixelRatio = window.devicePixelRatio || 1;
    const cappedPixelRatio = Math.min(pixelRatio, STAGE_DIMENSION_DEFAULTS.maxDevicePixelRatio);
    const adjustment = cappedPixelRatio / pixelRatio;
    return {
        width: width * adjustment,
        height: height * adjustment
    };
};

export {
    getFluidStageDimensions,
    getFullScreenStageDimensions,
    getRendererResizeDimensions,
    stageSizeToTransform
};
