import { config } from '../config.js';
import { el } from '../core/dom.js';
import { imageUrl } from '../core/paths.js';

/**
 * Screenshot gallery: one featured image (letterboxed over a blurred copy of
 * itself) and a scrolling strip of thumbnails. Arrow keys step through while
 * focus is in the gallery; swipe on the featured image does the same.
 * Styles: css/components/gallery.css.
 *
 * @param {string[]} images   repo-relative paths
 * @param {string} title      project title, used in alt text
 * @returns {HTMLElement}
 */
export function createGallery(images, title) {
    let current = -1;

    const backdrop = el('img', { className: 'gallery__backdrop', attrs: { alt: '', 'aria-hidden': 'true' } });
    const image = el('img', {
        className: 'gallery__image',
        attrs: { alt: '', decoding: 'async' },
        on: {
            load: () => featured.classList.remove('is-loading'),
            error: () => featured.classList.remove('is-loading')
        }
    });
    const featured = el('div', { className: 'gallery__featured' }, backdrop, image);

    const thumbs = images.map((path, index) => el('button', {
        className: 'gallery__thumb',
        attrs: { type: 'button', 'aria-label': `Show screenshot ${index + 1} of ${images.length}` },
        style: { '--thumb-bg': `url('${imageUrl(path, 'thumb')}')` },
        on: { click: () => show(index) }
    }, el('img', { attrs: { src: imageUrl(path, 'thumb'), alt: '', loading: 'lazy', decoding: 'async' } })));

    const strip = el('div', { className: 'gallery__thumbs' }, thumbs);
    if (images.length < 2) strip.hidden = true;

    function show(index) {
        const next = (index + images.length) % images.length;
        if (next === current) return;
        current = next;

        const url = imageUrl(images[current]);
        featured.classList.add('is-loading');
        backdrop.src = url;
        image.src = url;
        image.alt = `${title}, screenshot ${current + 1} of ${images.length}`;
        if (image.complete && image.naturalWidth) featured.classList.remove('is-loading');

        thumbs.forEach((thumb, i) => {
            const active = i === current;
            thumb.classList.toggle('is-active', active);
            if (active) thumb.setAttribute('aria-current', 'true');
            else thumb.removeAttribute('aria-current');
        });
        thumbs[current]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }

    const gallery = el('div', {
        className: 'gallery',
        attrs: { role: 'group', 'aria-label': `${title} screenshots` },
        on: {
            keydown: e => {
                if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
                if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
            }
        }
    }, featured, strip);

    addSwipe(featured, direction => show(current + direction));
    show(0);
    return gallery;
}

/** Calls onSwipe(+1) for a swipe left (next) and onSwipe(-1) for a swipe right. */
function addSwipe(target, onSwipe) {
    let startX = 0;
    target.addEventListener('touchstart', e => { startX = e.changedTouches[0].screenX; }, { passive: true });
    target.addEventListener('touchend', e => {
        const diff = startX - e.changedTouches[0].screenX;
        if (Math.abs(diff) > config.gallery.swipeThreshold) onSwipe(diff > 0 ? 1 : -1);
    }, { passive: true });
}
