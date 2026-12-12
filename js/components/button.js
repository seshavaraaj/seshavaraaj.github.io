import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';

/**
 * A link styled as a brush-stroke button (css/components/button.css).
 * @param {object} options
 * @param {string} options.label
 * @param {string} options.href
 * @param {string} [options.icon]       sprite id
 * @param {boolean} [options.ghost]     ink text with a brushed underline
 * @param {boolean} [options.download]
 */
export function linkButton({ label, href, icon: iconName, ghost = false, download = false }) {
    const external = /^https?:\/\//.test(href);
    return el('a', {
        className: ghost ? 'btn btn--ghost' : 'btn',
        attrs: {
            href,
            download,
            target: external ? '_blank' : null,
            rel: external ? 'noopener' : null
        }
    }, iconName && icon(iconName, { size: 20 }), label);
}
