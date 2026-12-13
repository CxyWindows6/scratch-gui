const WELCOME_SEEN_KEY = 'tw:welcome-seen';
const GUI_MODES = ['auto', 'lumen', 'onyx', 'hearth'];

const TIP_KEYS = {
    new: {
        comfortable: 'tw.welcome.tip.new.comfortable',
        compact: 'tw.welcome.tip.new.compact'
    },
    some: {
        comfortable: 'tw.welcome.tip.some.comfortable',
        compact: 'tw.welcome.tip.some.compact'
    },
    experienced: {
        comfortable: 'tw.welcome.tip.experienced.comfortable',
        compact: 'tw.welcome.tip.experienced.compact'
    }
};

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

/**
 * Convert questionnaire answers into the settings the editor can apply.
 * Experience and density only choose a first tip; density is never persisted.
 * @param {object} answers Questionnaire answers.
 * @returns {{guiMode: string, tabIndex: number, tipKey: string}} Onboarding preset.
 */
const getOnboardingPreset = (answers = {}) => {
    const safeAnswers = answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
    const experience = hasOwn(TIP_KEYS, safeAnswers.experience) ? safeAnswers.experience : 'new';
    const density = hasOwn(TIP_KEYS[experience], safeAnswers.density) ? safeAnswers.density : 'comfortable';

    return {
        guiMode: GUI_MODES.indexOf(safeAnswers.appearance) === -1 ? 'auto' : safeAnswers.appearance,
        tabIndex: safeAnswers.primaryUse === 'animation-story' ? 1 : 0,
        tipKey: TIP_KEYS[experience][density]
    };
};

/**
 * Read the first-visit flag without allowing storage failures to break startup.
 * @returns {boolean} Whether onboarding has been seen.
 */
const getWelcomeSeen = () => {
    try {
        return typeof localStorage !== 'undefined' && localStorage.getItem(WELCOME_SEEN_KEY) === '1';
    } catch (error) {
        return false;
    }
};

/**
 * Persist the first-visit flag.
 * @returns {boolean} Whether the flag was stored successfully.
 */
const markWelcomeSeen = () => {
    try {
        if (typeof localStorage === 'undefined') return false;
        localStorage.setItem(WELCOME_SEEN_KEY, '1');
        return true;
    } catch (error) {
        return false;
    }
};

export {
    getOnboardingPreset,
    getWelcomeSeen,
    markWelcomeSeen
};
