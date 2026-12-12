import { el } from '../core/dom.js';

/**
 * Day / night switch: a red sun knob that slides across a brushed track and
 * turns into a pale moon. Styles: css/components/theme-toggle.css.
 * @param {import('../core/theme.js').ThemeManager} theme
 */
export function createThemeToggle(theme) {
    const button = el('button', {
        className: 'theme-toggle',
        attrs: { type: 'button', role: 'switch', 'aria-label': 'Dark theme' },
        on: { click: () => theme.toggle(button) }
    },
        el('span', { className: 'theme-toggle__track', attrs: { 'aria-hidden': 'true' } },
            el('span', { className: 'theme-toggle__label theme-toggle__label--day', attrs: { lang: 'ja' }, text: '昼' }),
            el('span', { className: 'theme-toggle__label theme-toggle__label--night', attrs: { lang: 'ja' }, text: '夜' }),
            el('span', { className: 'theme-toggle__knob' })
        )
    );

    theme.subscribe(current => {
        const isDark = current === 'dark';
        button.setAttribute('aria-checked', String(isDark));
        button.title = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    });

    return button;
}
