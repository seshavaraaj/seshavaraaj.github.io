import { config } from '../config.js';

/**
 * Ink-soak reveal: elements start faded (.reveal) and get .is-visible when
 * they first scroll into view (css/components/reveal.css). With `stagger`,
 * neighbours fade in one after another.
 * @param {Iterable<HTMLElement>} elements
 */
export function revealOnScroll(elements, { stagger = false } = {}) {
    const items = Array.from(elements);
    const { rootMargin, threshold, stagger: step, staggerCycle } = config.reveal;

    items.forEach((item, index) => {
        item.classList.add('reveal');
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
