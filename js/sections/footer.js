import { el } from '../core/dom.js';
import { createHanko } from '../components/hanko.js';

export function renderFooter(site) {
    return el('footer', { className: 'site-footer' },
        createHanko({ small: true }),
        el('p', { text: `© ${new Date().getFullYear()} ${site.name}` })
    );
}
