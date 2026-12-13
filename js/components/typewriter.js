import { config } from '../config.js';
import { el } from '../core/dom.js';

/**
 * Types and deletes each phrase in turn, with a blinking brush caret
 * (css/components/typewriter.css). Pauses while the tab is hidden.
 * Screen readers get the full list once instead of the letter-by-letter churn.
 * Every phrase is also rendered invisibly in the same grid cell, so the box
 * always fits the longest one and the layout does not shift while typing.
 * @param {string[]} phrases
 */
export function createTypewriter(phrases, timing = config.typewriter) {
    const hidden = { 'aria-hidden': 'true' };
    const typed = el('span', { className: 'typewriter__text', attrs: hidden });
    const node = el('span', { className: 'typewriter' },
        el('span', { className: 'visually-hidden', text: phrases.join(', ') }),
        ...phrases.map((text) => el('span', { className: 'typewriter__sizer', attrs: hidden, text })),
        typed
    );
    if (phrases.length === 0) return node;

    let phrase = 0;
    let chars = 0;
    let deleting = false;
    let timer = null;

    const step = () => {
        timer = null;
        if (document.hidden) return;

        const text = phrases[phrase];
        chars += deleting ? -1 : 1;
        typed.textContent = text.slice(0, chars);

        let delay = deleting ? timing.deletingSpeed : timing.typingSpeed;
        if (!deleting && chars === text.length) {
            deleting = true;
            delay = timing.pauseAfterTyping;
        } else if (deleting && chars === 0) {
            deleting = false;
            phrase = (phrase + 1) % phrases.length;
            delay = timing.pauseBeforeNextWord;
        }
        timer = setTimeout(step, delay);
    };

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && timer === null) step();
    });
    timer = setTimeout(step, timing.typingSpeed);
    return node;
}
