import { config } from '../config.js';
import { svgEl } from './dom.js';

/**
 * An icon from the sprite (assets/icons.svg). Decorative: hidden from
 * assistive tech, so the surrounding text must carry the meaning.
 */
export function icon(name, { size, className = 'icon' } = {}) {
    return svgEl('svg', {
        className,
        attrs: { width: size, height: size, 'aria-hidden': 'true', focusable: 'false' }
    }, svgEl('use', { attrs: { href: `${config.iconSprite}#${name}` } }));
}
