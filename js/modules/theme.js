/**
 * Light / dark theme switch.
 *
 * - The inline script in <head> sets data-theme before first paint.
 * - A saved choice (localStorage "theme") wins; otherwise the OS setting is
 *   followed, including live changes to it.
 * - Where the View Transitions API exists, the new theme spreads out from the
 *   switch like ink soaking into paper (mask defined in theme-toggle.css).
 */

const STORAGE_KEY = 'theme';
const THEMES = ['light', 'dark'];

export class ThemeManager {
    constructor() {
        this.root = document.documentElement;
        this.toggles = Array.from(document.querySelectorAll('.theme-toggle'));
        this.metaThemeColor = document.querySelector('meta[name="theme-color"]');
        this.systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    }

    initialize() {
        this.syncUi();

        this.toggles.forEach(toggle => {
            toggle.addEventListener('click', () => this.toggle(toggle));
        });

        this.systemQuery.addEventListener('change', (e) => {
            if (!this.getSaved()) {
                this.apply(e.matches ? 'dark' : 'light');
            }
        });

        // Keep several open tabs in step
        window.addEventListener('storage', (e) => {
            if (e.key === STORAGE_KEY && THEMES.includes(e.newValue)) {
                this.apply(e.newValue);
            }
        });
    }

    get current() {
        return this.root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    getSaved() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return THEMES.includes(saved) ? saved : null;
        } catch (e) {
            return null;
        }
    }

    save(theme) {
        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch (e) {
            /* Private mode: the switch still works for this page view. */
        }
    }

    toggle(origin) {
        const next = this.current === 'dark' ? 'light' : 'dark';
        this.save(next);

        if (!document.startViewTransition || this.reducedMotion.matches) {
            this.apply(next);
            return;
        }

        const rect = origin.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        // Big enough to cover the farthest corner, plus room for the ragged edge
        const radius = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        ) * 1.45;

        // CSS colour transitions would replay inside the new snapshot and fight the
        // reveal, so they are switched off for the duration (see theme-toggle.css).
        this.root.classList.add('theme-switching');

        const transition = document.startViewTransition(() => this.apply(next));

        transition.ready.then(() => {
            const size = radius * 2;
            this.root.animate(
                {
                    maskSize: ['0px 0px', `${size}px ${size}px`],
                    maskPosition: [`${x}px ${y}px`, `${x - radius}px ${y - radius}px`]
                },
                {
                    duration: 900,
                    easing: 'cubic-bezier(0.65, 0, 0.25, 1)',
                    // Hold the fully spread mask until the transition tears down.
                    // Without this the mask snaps back to its small default size
                    // for a frame and the old theme flashes through.
                    fill: 'forwards',
                    pseudoElement: '::view-transition-new(root)'
                }
            );
        }).catch(() => { /* transition skipped: theme is already applied */ });

        transition.finished.finally(() => {
            this.root.classList.remove('theme-switching');
        });
    }

    apply(theme) {
        this.root.setAttribute('data-theme', theme);
        this.syncUi();
    }

    syncUi() {
        const isDark = this.current === 'dark';
        this.toggles.forEach(toggle => {
            toggle.setAttribute('aria-checked', String(isDark));
            toggle.title = isDark ? 'Switch to light theme' : 'Switch to dark theme';
        });

        if (this.metaThemeColor) {
            const color = getComputedStyle(this.root).getPropertyValue('--theme-color').trim();
            if (color) this.metaThemeColor.setAttribute('content', color);
        }
    }
}
