import { el } from '../core/dom.js';

/**
 * Section title with its small vertical Japanese label; the vermilion swash
 * under it is painted when the panel scrolls into view (css/components/section-title.css).
 */
export function sectionTitle({ title, ja }, tag = 'h2') {
    return el(tag, { className: 'section-title' },
        ja && el('span', { className: 'section-title__ja', attrs: { lang: 'ja' }, text: ja }),
        title
    );
}

/** A page section on an ink panel: title, then body. */
export function inkSection({ id, title, ja, className = '' }, ...body) {
    return el('section', {
        className: `ink-panel ${className}`.trim(),
        attrs: { id, 'aria-labelledby': `${id}-title` }
    }, withId(sectionTitle({ title, ja }), `${id}-title`), ...body);
}

function withId(node, id) {
    node.id = id;
    return node;
}
