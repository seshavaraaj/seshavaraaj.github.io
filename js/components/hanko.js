import { svgEl, el } from '../core/dom.js';

/**
 * The red seal logo: a brush-drawn gamepad cut out of a vermilion hanko.
 * Inline SVG (not the icon sprite) because it uses the in-document
 * #ink-brush filter (components/inkDefs.js), which external files cannot see.
 * assets/favicon.svg is a standalone copy with a fixed colour.
 */
const BODY = 'M19 21 H45 C51 21 54 25 55.5 31 L57.6 41 C58.6 46 54.6 48.6 51 45.6 L45.4 40.4 H18.6 L13 45.6 C9.4 48.6 5.4 46 6.4 41 L8.5 31 C10 25 13 21 19 21 Z';
const DPAD = 'M18.6 27.6 h3.2 v3.6 h3.6 v3.2 h-3.6 v3.6 h-3.2 v-3.6 h-3.6 v-3.2 h3.6 Z';

export function createHanko({ small = false } = {}) {
    const art = svgEl('g', {
        attrs: { filter: 'url(#ink-brush)', transform: 'translate(32 33.5) scale(0.88) translate(-32 -33.5)' }
    },
        svgEl('path', { className: 'hanko__body', attrs: { d: BODY } }),
        svgEl('path', { className: 'hanko__cut', attrs: { d: DPAD } }),
        svgEl('circle', { className: 'hanko__cut', attrs: { cx: 43.6, cy: 29.6, r: 2.4 } }),
        svgEl('circle', { className: 'hanko__cut', attrs: { cx: 48.4, cy: 34.6, r: 2.4 } })
    );

    return el('span', { className: small ? 'hanko hanko--small' : 'hanko', attrs: { 'aria-hidden': 'true' } },
        svgEl('svg', { className: 'hanko__icon', attrs: { viewBox: '5 5 54 54', focusable: 'false' } }, art)
    );
}
