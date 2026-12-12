import { config } from '../config.js';

/**
 * Light / dark theme state.
 *
 * - js/theme-boot.js sets data-theme on <html> before first paint.
 * - A saved choice (localStorage) wins; otherwise the OS setting is followed,
 *   including live changes to it. Open tabs stay in step via the storage event.
 * - toggle(origin) spreads the new theme out from `origin` like ink soaking
 *   into paper, where the View Transitions API exists (mask in theme-toggle.css).
 */

const THEMES = ['light', 'dark'];

export class ThemeManager {
    constructor() {
        this.root = document.documentElement;
        this.listeners = new Set();
        this.metaThemeColor = document.querySelector('meta[name="theme-color"]');
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!this.saved) this.apply(e.matches ? 'dark' : 'light');
        });
        window.addEventListener('storage', (e) => {
            if (e.key === config.theme.storageKey && THEMES.includes(e.newValue)) this.apply(e.newValue);
        });
        this.syncMetaColor();
    }

    get current() {
        return this.root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    get saved() {
        try {
            const value = localStorage.getItem(config.theme.storageKey);
            return THEMES.includes(value) ? value : null;
        } catch {
            return null;
        }
    }

    /** Calls listener(theme) now and after every change. */
    subscribe(listener) {
        this.listeners.add(listener);
        listener(this.current);
    }

    toggle(origin) {
        const next = this.current === 'dark' ? 'light' : 'dark';
        try {
            localStorage.setItem(config.theme.storageKey, next);
        } catch {
            /* Private mode: the switch still works for this page view. */
        }

        if (!document.startViewTransition || this.reducedMotion.matches || !origin) {
            this.apply(next);
            return;
        }
        this.spreadFrom(origin, () => this.apply(next));
    }

    spreadFrom(origin, update) {
        const rect = origin.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        // Big enough to cover the farthest corner, plus room for the ragged edge
        const radius = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        ) * 1.45;

        // CSS colour transitions would replay inside the new snapshot and fight
        // the reveal, so they are off for the duration (see theme-toggle.css).
        this.root.classList.add('theme-switching');
        const transition = document.startViewTransition(update);

        transition.ready.then(() => {
            const size = radius * 2;
            this.root.animate(
                {
                    maskSize: ['0px 0px', `${size}px ${size}px`],
                    maskPosition: [`${x}px ${y}px`, `${x - radius}px ${y - radius}px`]
                },
                {
                    duration: config.theme.revealMs,
                    easing: 'cubic-bezier(0.65, 0, 0.25, 1)',
                    // Hold the spread mask until the transition tears down; without
                    // it the mask snaps back for a frame and the old theme flashes.
                    fill: 'forwards',
                    pseudoElement: '::view-transition-new(root)'
                }
            );
        }).catch(() => { /* transition skipped: theme is already applied */ });

        transition.finished.finally(() => this.root.classList.remove('theme-switching'));
    }

    apply(theme) {
        this.root.setAttribute('data-theme', theme);
        this.syncMetaColor();
        this.listeners.forEach(listener => listener(theme));
    }

    /** Browser UI colour (mobile address bar) follows the paper colour. */
    syncMetaColor() {
        if (!this.metaThemeColor) return;
        const color = getComputedStyle(this.root).getPropertyValue('--theme-color').trim();
        if (color) this.metaThemeColor.setAttribute('content', color);
    }
}
