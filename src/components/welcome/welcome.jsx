import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';

import {getOnboardingPreset} from '../../lib/onboarding-presets';
import styles from './welcome.css';

const messages = defineMessages({
    brand: {
        id: 'tw.welcome.brand',
        description: 'Brand name at the top of the welcome page',
        defaultMessage: 'Surge Editor'
    },
    title: {
        id: 'tw.welcome.title',
        description: 'Main heading of the welcome page',
        defaultMessage: 'Make this workspace feel like yours.'
    },
    subtitle: {
        id: 'tw.welcome.subtitle',
        description: 'Introductory text below the welcome heading',
        defaultMessage: 'Answer a few quick questions, or jump straight into creating.'
    },
    close: {
        id: 'tw.welcome.close',
        description: 'Accessible label for the button that closes onboarding',
        defaultMessage: 'Close welcome'
    },
    skip: {
        id: 'tw.welcome.skip',
        description: 'Button that skips the onboarding questionnaire',
        defaultMessage: 'Skip setup'
    },
    progressLabel: {
        id: 'tw.welcome.progressLabel',
        description: 'Accessible label for the onboarding progress list',
        defaultMessage: 'Setup progress'
    },
    stepOneLabel: {
        id: 'tw.welcome.stepOneLabel',
        description: 'Label for the first onboarding step in the progress list',
        defaultMessage: 'Your style'
    },
    stepTwoLabel: {
        id: 'tw.welcome.stepTwoLabel',
        description: 'Label for the second onboarding step in the progress list',
        defaultMessage: 'Your focus'
    },
    stepThreeLabel: {
        id: 'tw.welcome.stepThreeLabel',
        description: 'Label for the third onboarding step in the progress list',
        defaultMessage: 'Ready'
    },
    shortcutsLabel: {
        id: 'tw.welcome.shortcutsLabel',
        description: 'Label above the project shortcut buttons',
        defaultMessage: 'Jump to'
    },
    newProject: {
        id: 'tw.welcome.newProject',
        description: 'Button that starts a new project',
        defaultMessage: 'New project'
    },
    openProject: {
        id: 'tw.welcome.openProject',
        description: 'Button that opens an existing project',
        defaultMessage: 'Open project'
    },
    example: {
        id: 'tw.welcome.example',
        description: 'Button that opens an example project',
        defaultMessage: 'Example'
    },
    back: {
        id: 'tw.welcome.back',
        description: 'Button that returns to the previous onboarding step',
        defaultMessage: 'Back'
    },
    continue: {
        id: 'tw.welcome.continue',
        description: 'Button that advances to the next onboarding step',
        defaultMessage: 'Continue'
    },
    start: {
        id: 'tw.welcome.start',
        description: 'Button that applies the onboarding preset and starts creating',
        defaultMessage: 'Start'
    },
    stepOneTitle: {
        id: 'tw.welcome.stepOneTitle',
        description: 'Heading for the first onboarding step',
        defaultMessage: 'How do you like to work?'
    },
    stepOneDescription: {
        id: 'tw.welcome.stepOneDescription',
        description: 'Description for the first onboarding step',
        defaultMessage: 'Choose a starting style. You can change your appearance later in Settings.'
    },
    experienceQuestion: {
        id: 'tw.welcome.experienceQuestion',
        description: 'Question about experience level',
        defaultMessage: 'What is your experience with Surge?'
    },
    experienceNewTitle: {
        id: 'tw.welcome.experienceNewTitle',
        description: 'Experience option for a new user',
        defaultMessage: 'New to Surge'
    },
    experienceNewDescription: {
        id: 'tw.welcome.experienceNewDescription',
        description: 'Description of the new user experience option',
        defaultMessage: 'Start with the basics'
    },
    experienceSomeTitle: {
        id: 'tw.welcome.experienceSomeTitle',
        description: 'Experience option for a user with some experience',
        defaultMessage: 'Some experience'
    },
    experienceSomeDescription: {
        id: 'tw.welcome.experienceSomeDescription',
        description: 'Description of the some experience option',
        defaultMessage: 'I know my way around'
    },
    experiencedTitle: {
        id: 'tw.welcome.experiencedTitle',
        description: 'Experience option for an experienced user',
        defaultMessage: 'Experienced'
    },
    experiencedDescription: {
        id: 'tw.welcome.experiencedDescription',
        description: 'Description of the experienced user option',
        defaultMessage: 'Ready to move quickly'
    },
    appearanceQuestion: {
        id: 'tw.welcome.appearanceQuestion',
        description: 'Question about preferred interface appearance',
        defaultMessage: 'Which appearance do you prefer?'
    },
    appearanceAutoTitle: {
        id: 'tw.welcome.appearanceAutoTitle',
        description: 'Automatic appearance option',
        defaultMessage: 'Automatic'
    },
    appearanceAutoDescription: {
        id: 'tw.welcome.appearanceAutoDescription',
        description: 'Description of the automatic appearance option',
        defaultMessage: 'Match your system'
    },
    appearanceLumenTitle: {
        id: 'tw.welcome.appearanceLumenTitle',
        description: 'Light appearance option',
        defaultMessage: 'Light'
    },
    appearanceLumenDescription: {
        id: 'tw.welcome.appearanceLumenDescription',
        description: 'Description of the light appearance option',
        defaultMessage: 'Calm paper tones'
    },
    appearanceOnyxTitle: {
        id: 'tw.welcome.appearanceOnyxTitle',
        description: 'Dark appearance option',
        defaultMessage: 'Dark'
    },
    appearanceOnyxDescription: {
        id: 'tw.welcome.appearanceOnyxDescription',
        description: 'Description of the dark appearance option',
        defaultMessage: 'Cool slate tones'
    },
    appearanceHearthTitle: {
        id: 'tw.welcome.appearanceHearthTitle',
        description: 'Warm dark appearance option',
        defaultMessage: 'Warm dark'
    },
    appearanceHearthDescription: {
        id: 'tw.welcome.appearanceHearthDescription',
        description: 'Description of the warm dark appearance option',
        defaultMessage: 'Cozy amber accents'
    },
    densityQuestion: {
        id: 'tw.welcome.densityQuestion',
        description: 'Question about preferred interface density',
        defaultMessage: 'Which interface density feels right?'
    },
    densityComfortableTitle: {
        id: 'tw.welcome.densityComfortableTitle',
        description: 'Comfortable interface density option',
        defaultMessage: 'Comfortable'
    },
    densityComfortableDescription: {
        id: 'tw.welcome.densityComfortableDescription',
        description: 'Description of the comfortable density option',
        defaultMessage: 'More breathing room'
    },
    densityCompactTitle: {
        id: 'tw.welcome.densityCompactTitle',
        description: 'Compact interface density option',
        defaultMessage: 'Compact'
    },
    densityCompactDescription: {
        id: 'tw.welcome.densityCompactDescription',
        description: 'Description of the compact density option',
        defaultMessage: 'More at a glance'
    },
    densityHint: {
        id: 'tw.welcome.densityHint',
        description: 'Explains that experience and density only tailor the first tip',
        defaultMessage: 'Experience and density only choose a first tip. Your workspace density is not changed.'
    },
    stepTwoTitle: {
        id: 'tw.welcome.stepTwoTitle',
        description: 'Heading for the second onboarding step',
        defaultMessage: 'What will you create first?'
    },
    stepTwoDescription: {
        id: 'tw.welcome.stepTwoDescription',
        description: 'Description for the second onboarding step',
        defaultMessage: 'We will open the most useful tab for your first idea.'
    },
    primaryUseQuestion: {
        id: 'tw.welcome.primaryUseQuestion',
        description: 'Question about the primary use for the editor',
        defaultMessage: 'Choose your primary use'
    },
    gamesTitle: {
        id: 'tw.welcome.gamesTitle',
        description: 'Primary use option for making games',
        defaultMessage: 'Games'
    },
    gamesDescription: {
        id: 'tw.welcome.gamesDescription',
        description: 'Description of the games primary use option',
        defaultMessage: 'Play, score, and challenge'
    },
    animationStoryTitle: {
        id: 'tw.welcome.animationStoryTitle',
        description: 'Primary use option for animation and stories',
        defaultMessage: 'Animation & stories'
    },
    animationStoryDescription: {
        id: 'tw.welcome.animationStoryDescription',
        description: 'Description of the animation and stories primary use option',
        defaultMessage: 'Characters, scenes, and dialogue'
    },
    educationTitle: {
        id: 'tw.welcome.educationTitle',
        description: 'Primary use option for education',
        defaultMessage: 'Education'
    },
    educationDescription: {
        id: 'tw.welcome.educationDescription',
        description: 'Description of the education primary use option',
        defaultMessage: 'Lessons, demos, and experiments'
    },
    exploreTitle: {
        id: 'tw.welcome.exploreTitle',
        description: 'Primary use option for exploring the editor',
        defaultMessage: 'Explore'
    },
    exploreDescription: {
        id: 'tw.welcome.exploreDescription',
        description: 'Description of the explore primary use option',
        defaultMessage: 'See what is possible'
    },
    stepThreeTitle: {
        id: 'tw.welcome.stepThreeTitle',
        description: 'Heading for the third onboarding step',
        defaultMessage: 'Here is your starting preset.'
    },
    stepThreeDescription: {
        id: 'tw.welcome.stepThreeDescription',
        description: 'Description for the third onboarding step',
        defaultMessage: 'Review your choices before entering the editor.'
    },
    summaryTitle: {
        id: 'tw.welcome.summaryTitle',
        description: 'Heading for the preset summary',
        defaultMessage: 'Your preset'
    },
    summaryAppearance: {
        id: 'tw.welcome.summaryAppearance',
        description: 'Label for the appearance row in the preset summary',
        defaultMessage: 'Appearance'
    },
    summaryTab: {
        id: 'tw.welcome.summaryTab',
        description: 'Label for the starting tab row in the preset summary',
        defaultMessage: 'Starting tab'
    },
    summaryCodeTab: {
        id: 'tw.welcome.summaryCodeTab',
        description: 'Name of the Code tab in the preset summary',
        defaultMessage: 'Code'
    },
    summaryCostumesTab: {
        id: 'tw.welcome.summaryCostumesTab',
        description: 'Name of the Costumes tab in the preset summary',
        defaultMessage: 'Costumes'
    },
    summaryTip: {
        id: 'tw.welcome.summaryTip',
        description: 'Label for the tailored first tip in the preset summary',
        defaultMessage: 'Your first tip'
    },
    settingsNote: {
        id: 'tw.welcome.settingsNote',
        description: 'Note that onboarding presets can be changed later',
        defaultMessage: 'Presets can be changed anytime in Settings.'
    },
    tipNewComfortable: {
        id: 'tw.welcome.tip.new.comfortable',
        description: 'First tip for a new user who prefers comfortable density',
        defaultMessage: 'Start with a few motion blocks, then press the green flag to see your sprite move.'
    },
    tipNewCompact: {
        id: 'tw.welcome.tip.new.compact',
        description: 'First tip for a new user who prefers compact density',
        defaultMessage: 'Drag an Events block into the workspace, add a motion block, and press the green flag.'
    },
    tipSomeComfortable: {
        id: 'tw.welcome.tip.some.comfortable',
        description: 'First tip for a user with some experience who prefers comfortable density',
        defaultMessage: 'Connect an Events block to a Control block to build your first interactive sequence.'
    },
    tipSomeCompact: {
        id: 'tw.welcome.tip.some.compact',
        description: 'First tip for a user with some experience who prefers compact density',
        defaultMessage: 'Use Ctrl+F to find blocks quickly, then connect an Events block to a Control block.'
    },
    tipExperiencedComfortable: {
        id: 'tw.welcome.tip.experienced.comfortable',
        description: 'First tip for an experienced user who prefers comfortable density',
        defaultMessage: 'Make a custom block to keep your next project modular and easy to extend.'
    },
    tipExperiencedCompact: {
        id: 'tw.welcome.tip.experienced.compact',
        description: 'First tip for an experienced user who prefers compact density',
        defaultMessage: 'Use My Blocks to package a repeated sequence, then reuse it across your project.'
    }
});

const STEP_TITLES = [messages.stepOneTitle, messages.stepTwoTitle, messages.stepThreeTitle];
const STEP_DESCRIPTIONS = [messages.stepOneDescription, messages.stepTwoDescription, messages.stepThreeDescription];
const STEP_LABELS = [messages.stepOneLabel, messages.stepTwoLabel, messages.stepThreeLabel];

const EXPERIENCE_OPTIONS = [
    {value: 'new', title: messages.experienceNewTitle, description: messages.experienceNewDescription},
    {value: 'some', title: messages.experienceSomeTitle, description: messages.experienceSomeDescription},
    {value: 'experienced', title: messages.experiencedTitle, description: messages.experiencedDescription}
];

const APPEARANCE_OPTIONS = [
    {value: 'auto', title: messages.appearanceAutoTitle, description: messages.appearanceAutoDescription},
    {value: 'lumen', title: messages.appearanceLumenTitle, description: messages.appearanceLumenDescription},
    {value: 'onyx', title: messages.appearanceOnyxTitle, description: messages.appearanceOnyxDescription},
    {value: 'hearth', title: messages.appearanceHearthTitle, description: messages.appearanceHearthDescription}
];

const DENSITY_OPTIONS = [
    {
        value: 'comfortable',
        title: messages.densityComfortableTitle,
        description: messages.densityComfortableDescription
    },
    {value: 'compact', title: messages.densityCompactTitle, description: messages.densityCompactDescription}
];

const PRIMARY_USE_OPTIONS = [
    {value: 'games', title: messages.gamesTitle, description: messages.gamesDescription},
    {value: 'animation-story', title: messages.animationStoryTitle, description: messages.animationStoryDescription},
    {value: 'education', title: messages.educationTitle, description: messages.educationDescription},
    {value: 'explore', title: messages.exploreTitle, description: messages.exploreDescription}
];

const TIP_MESSAGES = {
    'tw.welcome.tip.new.comfortable': messages.tipNewComfortable,
    'tw.welcome.tip.new.compact': messages.tipNewCompact,
    'tw.welcome.tip.some.comfortable': messages.tipSomeComfortable,
    'tw.welcome.tip.some.compact': messages.tipSomeCompact,
    'tw.welcome.tip.experienced.comfortable': messages.tipExperiencedComfortable,
    'tw.welcome.tip.experienced.compact': messages.tipExperiencedCompact
};

const INITIAL_ANSWERS = {
    experience: 'new',
    appearance: 'auto',
    density: 'comfortable',
    primaryUse: 'explore'
};

const messageShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    defaultMessage: PropTypes.string,
    description: PropTypes.string
});

const ChoiceGroup = props => {
    const handleChange = React.useCallback(event => {
        props.onChange(props.name, event.target.value);
    }, [props.name, props.onChange]);

    return (
        <fieldset className={styles.question}>
            <legend className={styles.questionTitle}>{props.intl.formatMessage(props.legend)}</legend>
            {props.hint ? <p className={styles.hint}>{props.intl.formatMessage(props.hint)}</p> : null}
            <div className={styles.optionGrid}>
                {props.options.map(option => (
                    <label
                        className={styles.option}
                        key={option.value}
                    >
                        <input
                            checked={props.value === option.value}
                            className={styles.radio}
                            name={`welcome-${props.name}`}
                            onChange={handleChange}
                            type="radio"
                            value={option.value}
                        />
                        <span className={styles.optionBody}>
                            <span className={styles.optionCopy}>
                                <span className={styles.optionTitle}>
                                    {props.intl.formatMessage(option.title)}
                                </span>
                                {option.description ? (
                                    <span className={styles.optionDescription}>
                                        {props.intl.formatMessage(option.description)}
                                    </span>
                                ) : null}
                            </span>
                            <span
                                aria-hidden="true"
                                className={styles.checkMark}
                            />
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
};

ChoiceGroup.propTypes = {
    intl: intlShape.isRequired,
    legend: messageShape.isRequired,
    hint: messageShape,
    name: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    options: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        title: messageShape.isRequired,
        description: messageShape
    })).isRequired,
    value: PropTypes.string.isRequired
};

const Welcome = props => {
    const [step, setStep] = React.useState(0);
    const [answers, setAnswers] = React.useState(INITIAL_ANSWERS);
    const headingRef = React.useRef(null);
    const previousStepRef = React.useRef(step);

    React.useEffect(() => {
        if (previousStepRef.current !== step && headingRef.current) {
            headingRef.current.focus();
        }
        previousStepRef.current = step;
    }, [step]);

    const preset = getOnboardingPreset(answers);
    const selectedAppearance = APPEARANCE_OPTIONS.find(option => option.value === answers.appearance) ||
        APPEARANCE_OPTIONS[0];
    const selectedTip = TIP_MESSAGES[preset.tipKey];
    const selectedTab = preset.tabIndex === 1 ? messages.summaryCostumesTab : messages.summaryCodeTab;

    const handleAnswerChange = React.useCallback((name, value) => {
        setAnswers(currentAnswers => ({...currentAnswers, [name]: value}));
    }, []);

    const goBack = React.useCallback(() => {
        setStep(currentStep => Math.max(0, currentStep - 1));
    }, []);

    const goForward = React.useCallback(() => {
        setStep(currentStep => Math.min(STEP_TITLES.length - 1, currentStep + 1));
    }, []);

    const completeOnboarding = React.useCallback(() => {
        props.onComplete(preset);
    }, [preset, props.onComplete]);

    return (
        <section
            aria-labelledby="welcome-title"
            className={styles.welcome}
        >
            <header className={styles.topbar}>
                <div className={styles.brand}>
                    <span
                        aria-hidden="true"
                        className={styles.brandDot}
                    />
                    <FormattedMessage {...messages.brand} />
                </div>
                <button
                    aria-label={props.intl.formatMessage(messages.close)}
                    className={classNames(styles.button, styles.closeButton)}
                    onClick={props.onSkip}
                    type="button"
                >
                    <span
                        aria-hidden="true"
                        className={styles.closeIcon}
                    />
                </button>
            </header>

            <div className={styles.content}>
                <div className={styles.intro}>
                    <h1
                        className={styles.title}
                        id="welcome-title"
                    >
                        <FormattedMessage {...messages.title} />
                    </h1>
                    <p className={styles.subtitle}>
                        <FormattedMessage {...messages.subtitle} />
                    </p>
                </div>

                <ol
                    aria-label={props.intl.formatMessage(messages.progressLabel)}
                    className={styles.progress}
                >
                    {STEP_LABELS.map((label, index) => (
                        <li
                            aria-current={step === index ? 'step' : null}
                            aria-label={props.intl.formatMessage(label)}
                            className={classNames(styles.progressStep, {
                                [styles.isActive]: step === index,
                                [styles.isComplete]: index < step
                            })}
                            key={label.id}
                        >
                            <span
                                aria-hidden="true"
                                className={styles.progressNumber}
                            >{index + 1}</span>
                            <span
                                aria-hidden="true"
                                className={styles.progressLabel}
                            >
                                {props.intl.formatMessage(label)}
                            </span>
                        </li>
                    ))}
                </ol>

                <div className={styles.questionnaire}>
                    <h2
                        className={styles.stepTitle}
                        ref={headingRef}
                        tabIndex="-1"
                    >
                        <FormattedMessage {...STEP_TITLES[step]} />
                    </h2>
                    <p className={styles.stepDescription}>
                        <FormattedMessage {...STEP_DESCRIPTIONS[step]} />
                    </p>

                    {step === 0 ? (
                        <div className={styles.stepBody}>
                            <ChoiceGroup
                                intl={props.intl}
                                legend={messages.experienceQuestion}
                                name="experience"
                                onChange={handleAnswerChange}
                                options={EXPERIENCE_OPTIONS}
                                value={answers.experience}
                            />
                            <ChoiceGroup
                                intl={props.intl}
                                legend={messages.appearanceQuestion}
                                name="appearance"
                                onChange={handleAnswerChange}
                                options={APPEARANCE_OPTIONS}
                                value={answers.appearance}
                            />
                            <ChoiceGroup
                                hint={messages.densityHint}
                                intl={props.intl}
                                legend={messages.densityQuestion}
                                name="density"
                                onChange={handleAnswerChange}
                                options={DENSITY_OPTIONS}
                                value={answers.density}
                            />
                        </div>
                    ) : null}

                    {step === 1 ? (
                        <div className={styles.stepBody}>
                            <ChoiceGroup
                                intl={props.intl}
                                legend={messages.primaryUseQuestion}
                                name="primaryUse"
                                onChange={handleAnswerChange}
                                options={PRIMARY_USE_OPTIONS}
                                value={answers.primaryUse}
                            />
                        </div>
                    ) : null}

                    {step === 2 ? (
                        <div className={styles.stepBody}>
                            <div className={styles.summary}>
                                <h3 className={styles.summaryTitle}>
                                    <FormattedMessage {...messages.summaryTitle} />
                                </h3>
                                <dl className={styles.summaryList}>
                                    <div className={styles.summaryRow}>
                                        <dt>
                                            <FormattedMessage {...messages.summaryAppearance} />
                                        </dt>
                                        <dd>{props.intl.formatMessage(selectedAppearance.title)}</dd>
                                    </div>
                                    <div className={styles.summaryRow}>
                                        <dt>
                                            <FormattedMessage {...messages.summaryTab} />
                                        </dt>
                                        <dd>{props.intl.formatMessage(selectedTab)}</dd>
                                    </div>
                                </dl>
                                <div className={styles.tip}>
                                    <span className={styles.tipLabel}>
                                        <FormattedMessage {...messages.summaryTip} />
                                    </span>
                                    <p className={styles.tipText}>
                                        {props.intl.formatMessage(selectedTip)}
                                    </p>
                                </div>
                            </div>
                            <p className={styles.settingsNote}>
                                <FormattedMessage {...messages.settingsNote} />
                            </p>
                        </div>
                    ) : null}

                    <footer className={styles.footer}>
                        <button
                            className={classNames(styles.button, styles.textButton)}
                            onClick={props.onSkip}
                            type="button"
                        >
                            <FormattedMessage {...messages.skip} />
                        </button>
                        <div className={styles.navigation}>
                            {step > 0 ? (
                                <button
                                    className={classNames(styles.button, styles.secondaryButton)}
                                    onClick={goBack}
                                    type="button"
                                >
                                    <FormattedMessage {...messages.back} />
                                </button>
                            ) : null}
                            {step < STEP_TITLES.length - 1 ? (
                                <button
                                    className={classNames(styles.button, styles.primaryButton)}
                                    onClick={goForward}
                                    type="button"
                                >
                                    <FormattedMessage {...messages.continue} />
                                </button>
                            ) : (
                                <button
                                    className={classNames(styles.button, styles.primaryButton)}
                                    onClick={completeOnboarding}
                                    type="button"
                                >
                                    <FormattedMessage {...messages.start} />
                                </button>
                            )}
                        </div>
                    </footer>
                </div>

                <nav
                    aria-label={props.intl.formatMessage(messages.shortcutsLabel)}
                    className={styles.shortcuts}
                >
                    <span className={styles.shortcutsLabel}>
                        <FormattedMessage {...messages.shortcutsLabel} />
                    </span>
                    <div className={styles.shortcutButtons}>
                        <button
                            className={styles.shortcutButton}
                            onClick={props.onNewProject}
                            type="button"
                        >
                            <FormattedMessage {...messages.newProject} />
                        </button>
                        <button
                            className={styles.shortcutButton}
                            onClick={props.onOpenProject}
                            type="button"
                        >
                            <FormattedMessage {...messages.openProject} />
                        </button>
                        <button
                            className={styles.shortcutButton}
                            onClick={props.onExample}
                            type="button"
                        >
                            <FormattedMessage {...messages.example} />
                        </button>
                    </div>
                </nav>
            </div>
        </section>
    );
};

Welcome.propTypes = {
    intl: intlShape.isRequired,
    onComplete: PropTypes.func.isRequired,
    onSkip: PropTypes.func.isRequired,
    onNewProject: PropTypes.func.isRequired,
    onOpenProject: PropTypes.func.isRequired,
    onExample: PropTypes.func.isRequired
};

export default injectIntl(Welcome);
