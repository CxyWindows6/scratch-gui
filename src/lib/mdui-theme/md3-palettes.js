// Surge Editor — Material You palette registry.
//
// The seed list itself lives in ./palette-seeds.json, NOT here. That file is read
// by BOTH this module (through the bundler) and by ./check-tokens.mjs (through
// node:fs), which is the only way the browser and the generator can be guaranteed
// to agree. They used to keep separate lists; they drifted, and the browser ended
// up shipping a default palette id with no matching CSS block.
//
// To change the brand colour: edit ./palette-seeds.json, then run
//     node src/lib/mdui-theme/check-tokens.mjs --write
// which regenerates ./palettes.css. Nothing else needs editing.

import seedSource from './palette-seeds.json';

/**
 * @typedef {object} PaletteSeed
 * @property {string} id Stable id used in the data-surge-palette attribute and
 *     in storage. Never rename an id that has shipped.
 * @property {string} seed The Material You source colour, #rrggbb.
 * @property {string} label Human-readable brand name (not translated).
 * @property {string} note One-line description of what the palette feels like.
 * @property {string|null} accent Matching key in ACCENT_SEED_COLORS when the
 *     legacy accent picker can reach this palette, else null.
 */

/** @type {PaletteSeed[]} */
const PALETTE_SEEDS = seedSource.seeds;

const PALETTE_IDS = PALETTE_SEEDS.map(entry => entry.id);
const DEFAULT_PALETTE_ID = seedSource.defaultPalette;

// The default must actually exist. check-tokens.mjs asserts this too, but a
// mistake here is invisible until the first paint, so fail loudly at import time.
if (PALETTE_IDS.indexOf(DEFAULT_PALETTE_ID) === -1) {
    throw new Error(
        `palette-seeds.json: defaultPalette "${DEFAULT_PALETTE_ID}" is not one of: ${PALETTE_IDS.join(', ')}`
    );
}

// Sentinel for "not one of our generated palettes". Setting data-surge-palette to
// this value matches no rule in palettes.css on purpose, which hands colour
// control back to mdui's own setColorScheme() output — used when the legacy
// accent is a custom seed with no generated counterpart.
const CUSTOM_PALETTE_ID = 'custom';

/**
 * Normalize a palette id, falling back to the default for unknown values.
 * @param {string} id Candidate id, e.g. 'lagoon'.
 * @returns {string} A valid palette id.
 */
const resolvePaletteId = id => (PALETTE_IDS.indexOf(id) === -1 ? DEFAULT_PALETTE_ID : id);

/**
 * Look up a palette seed entry.
 * @param {string} id Palette id, e.g. 'lagoon'.
 * @returns {PaletteSeed} The seed entry (falls back to the default palette).
 */
const getPaletteSeed = id => PALETTE_SEEDS[PALETTE_IDS.indexOf(resolvePaletteId(id))];

export {
    PALETTE_SEEDS,
    PALETTE_IDS,
    DEFAULT_PALETTE_ID,
    CUSTOM_PALETTE_ID,
    resolvePaletteId,
    getPaletteSeed
};
