import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { assetUrl } from '../core/paths.js';
import { createHanko } from '../components/hanko.js';
import { createThemeToggle } from '../components/themeToggle.js';

/**
 * Seal + name, one nav link per page section (in page order) plus the CV,
 * and the theme switch.
 */
export function renderHeader(site, theme) {
    const links = site.sections.map(section =>
        navLink({ href: `#${section.id}`, label: section.nav ?? section.title, iconName: section.icon })
    );
    links.push(navLink({ href: assetUrl(site.cv), label: 'CV', iconName: 'download', download: true }));

    return el('header', { className: 'site-header' },
        el('a', { className: 'brand', attrs: { href: '#top', 'aria-label': `${site.name}, back to top` } },
            createHanko(),
            el('span', { className: 'brand__name', text: site.name })
        ),
        el('nav', { className: 'site-nav', attrs: { 'aria-label': 'Main' } },
            el('ul', { className: 'site-nav__list' }, links.map(link => el('li', {}, link)))
        ),
        createThemeToggle(theme)
    );
}

function navLink({ href, label, iconName, download = false }) {
    return el('a', { className: 'site-nav__link', attrs: { href, download } }, icon(iconName, { size: 16 }), label);
}
