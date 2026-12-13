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
        /** Start settling just before an element enters view. */
        rootMargin: '0px 0px 10% 0px',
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
    },

    /**
     * PDF.js draws the CV in the CV viewer. Loaded from the CDN only when the
     * viewer first opens. The legacy build carries polyfills for the newest JS
     * the modern build needs. Bump both URLs together.
     */
    pdf: {
        lib: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/pdf.min.mjs',
        worker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/pdf.worker.min.mjs',
        /** A page is never drawn larger than this many times its natural size. */
        maxScale: 2,
        /** Canvas pixels per CSS pixel are capped here, to bound memory on very dense screens. */
        maxPixelRatio: 3,
        /** Wait this long after the viewer stops resizing before redrawing the pages. */
        resizeDebounceMs: 150
    }
};
