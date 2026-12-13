import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { CV_HASH } from '../core/router.js';
import { createThemeToggle } from '../components/themeToggle.js';

/**
 * Centered nav: one link per page section (in page order) plus the CV viewer,
 * with the theme switch at the right edge. The name lives in the hero.
 */
export function renderHeader(site, theme) {
    const links = site.sections.map(section =>
        navLink({ href: `#${section.id}`, label: section.nav ?? section.title, iconName: section.icon })
    );
    links.push(navLink({ href: CV_HASH, label: 'CV', iconName: 'eye' }));

    return el('header', { className: 'site-header' },
        el('nav', { className: 'site-nav', attrs: { 'aria-label': 'Main' } },
            el('ul', { className: 'site-nav__list' }, links.map(link => el('li', {}, link)))
        ),
        createThemeToggle(theme)
    );
}

function navLink({ href, label, iconName }) {
    return el('a', { className: 'site-nav__link', attrs: { href } }, icon(iconName, { size: 16 }), label);
}
