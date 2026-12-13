import { el, svgEl } from '../core/dom.js';
import { CV_HASH } from '../core/router.js';
import { linkButton } from '../components/button.js';
import { createTypewriter } from '../components/typewriter.js';

/** Name, typed role line, intro, actions, and the enso with the red sun. */
export function renderHero(site) {
    const { hero } = site;
    const actions = hero.actions.map(action => linkButton({
        label: action.label,
        href: action.kind === 'cv' ? CV_HASH : action.href,
        icon: action.icon,
        ghost: action.style === 'ghost'
    }));

    // No id="top" here: with no such element, #top scrolls to the page start (header included)
    return el('section', { className: 'hero', attrs: { 'aria-label': 'About me' } },
        el('div', { className: 'hero__text' },
            el('p', { className: 'hero__kicker' },
                el('span', { className: 'hero__kicker-ja', attrs: { lang: 'ja' }, text: hero.kicker.ja }),
                hero.kicker.text
            ),
            el('h1', { className: 'hero__name', text: site.name }),
            el('p', { className: 'hero__role' }, createTypewriter(hero.roles)),
            el('p', { className: 'hero__about', text: hero.about }),
            el('div', { className: 'hero__actions' }, actions)
        ),
        el('div', { className: 'hero__art', attrs: { 'aria-hidden': 'true' } },
            el('p', { className: 'hero__vertical', attrs: { lang: 'ja' }, text: hero.vertical }),
            enso()
        )
    );
}

/** Enso drawn on by a stroke mask over a red sun; both shapes are generated brush assets. */
function enso() {
    return svgEl('svg', { className: 'enso', attrs: { viewBox: '0 0 400 400' } },
        svgEl('defs', {},
            svgEl('mask', { attrs: { id: 'enso-reveal', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 400, height: 400 } },
                svgEl('circle', {
                    className: 'enso__draw',
                    attrs: {
                        cx: 200, cy: 200, r: 149, fill: 'none', stroke: '#fff', 'stroke-width': 56,
                        'stroke-linecap': 'round', pathLength: 100, transform: 'rotate(-60 200 200)'
                    }
                })
            )
        ),
        svgEl('use', { className: 'enso__sun', attrs: { href: '/assets/brush/sun.svg#sun' } }),
        svgEl('g', { attrs: { mask: 'url(#enso-reveal)' } },
            svgEl('use', { className: 'enso__ink', attrs: { href: '/assets/brush/enso.svg#enso' } })
        )
    );
}
