import { config } from '../config.js';
import { isSectionHash } from '../core/router.js';

/**
 * Ink-soak reveal: elements start softly faded (.reveal) and get .is-visible
 * when they first scroll into view (css/components/reveal.css). Content is
 * never fully hidden, so a section never reads as empty.
 * With `stagger`, neighbours settle one after another.
 * With `inner`, the element itself (paper, border, title) stays put and only
 * its other children settle in.
 * @param {Iterable<HTMLElement>} elements
 */
export function revealOnScroll(elements, { stagger = false, inner = false } = {}) {
    const items = Array.from(elements);
    const { rootMargin, threshold, stagger: step, staggerCycle } = config.reveal;

    items.forEach((item, index) => {
        item.classList.add(inner ? 'reveal--inner' : 'reveal');
        if (stagger) item.style.transitionDelay = `${(index % staggerCycle) * step}s`;
    });

    if (!('IntersectionObserver' in window)) {
        items.forEach(item => item.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const item = entry.target;
            item.classList.add('is-visible');
            observer.unobserve(item);
            // Drop the stagger delay afterwards so hover transitions stay snappy
            if (item.style.transitionDelay) {
                item.addEventListener('transitionend', () => { item.style.transitionDelay = ''; }, { once: true });
            }
        });
    }, { rootMargin, threshold });

    items.forEach(item => observer.observe(item));
}

/** Shows `root` and everything inside it that is waiting to be revealed, now. */
export function revealNow(root) {
    root.classList.add('is-visible');
    root.querySelectorAll('.reveal, .reveal--inner').forEach(item => item.classList.add('is-visible'));
}

/**
 * Nav links jump straight to a section: reveal it at once so the visitor
 * never lands on content that is still settling. Project routes are ignored.
 */
export function revealOnSectionLinks() {
    document.addEventListener('click', event => {
        const link = event.target.closest?.('a[href]');
        const hash = link?.getAttribute('href');
        if (!isSectionHash(hash)) return;
        const target = document.getElementById(hash.slice(1));
        if (target) revealNow(target);
    });
}
