/**
 * Site-wide constants. Content (text, links, projects) lives in data/*.json,
 * not here; this file only holds behaviour settings.
 */
export const config = {
    /** Content files, fetched once at start-up (see core/content.js). */
    dataFiles: {
        site: 'data/site.json',
        experience: 'data/experience.json',
        skills: 'data/skills.json',
        projects: 'data/projects.json'
    },

    /** Root-relative on purpose: the site is served from the domain root. */
    iconSprite: '/assets/icons.svg',

    typewriter: {
        typingSpeed: 150,
        deletingSpeed: 75,
        pauseAfterTyping: 2000,
        pauseBeforeNextWord: 500
    },

    reveal: {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.08,
        /** Seconds between neighbouring cards fading in. */
        stagger: 0.08,
        /** The stagger restarts every this many cards. */
        staggerCycle: 6
    },

    theme: {
        /** Also hard-coded in js/theme-boot.js, which cannot import modules. */
        storageKey: 'theme',
        revealMs: 900
    },

    gallery: {
        swipeThreshold: 50
    },

    dialog: {
        /** Must match the longest transition in css/components/dialog.css. */
        closeMs: 400
    }
};
