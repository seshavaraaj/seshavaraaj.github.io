import { el } from '../core/dom.js';

export function renderFooter(site) {
    return el('footer', { className: 'site-footer' },
        el('p', { text: `© ${new Date().getFullYear()} ${site.name}` })
    );
}
