import { config } from '../config.js';
import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';

/** Each dialog gets its own title id, so aria-labelledby stays unique. */
let dialogCount = 0;

/**
 * Modal dialog on a native <dialog> (showModal makes the page behind inert,
 * Esc closes it). Adds: fade/scale in and out, page scroll lock, closing on a
 * click outside the paper, and focus returned to where it was.
 * Styles: css/components/dialog.css.
 *
 * @param {object} options
 * @param {(reason: 'user') => void} [options.onRequestClose]
 *        Called when the user asks to close (Esc, close button, outside click).
 *        Defaults to closing straight away; the project viewer uses it to
 *        leave its route first.
 * @param {string} [options.className]   extra class on the <dialog>, e.g. a size modifier
 */
export function createDialog({ onRequestClose, className } = {}) {
    const titleId = `dialog-title-${++dialogCount}`;
    const title = el('h2', { className: 'dialog__title', attrs: { id: titleId } });
    const body = el('div', { className: 'dialog__body' });
    const footer = el('div', { className: 'dialog__footer' });
    const requestClose = () => (onRequestClose ? onRequestClose('user') : api.close());

    const panel = el('div', { className: 'dialog__panel', attrs: { tabindex: -1 } },
        el('div', { className: 'dialog__header' },
            title,
            el('button', {
                className: 'dialog__close',
                attrs: { type: 'button', 'aria-label': 'Close' },
                on: { click: requestClose }
            }, icon('close', { size: 24 }))
        ),
        body,
        footer
    );

    const dialog = el('dialog', {
        className: className ? `dialog ${className}` : 'dialog',
        attrs: { 'aria-labelledby': titleId },
        on: {
            cancel: e => { e.preventDefault(); requestClose(); },
            click: e => { if (e.target === dialog) requestClose(); }
        }
    }, panel);
    document.body.append(dialog);

    let returnFocus = null;
    let closeTimer = 0;

    const api = {
        title, body, footer, requestClose,

        get isOpen() { return dialog.open && !dialog.classList.contains('is-closing'); },

        open() {
            clearTimeout(closeTimer);
            dialog.classList.remove('is-closing');
            if (!dialog.open) {
                returnFocus = document.activeElement;
                dialog.showModal();
            }
            document.documentElement.classList.add('is-scroll-locked');
            body.scrollTop = 0;
            // Focus the paper itself, not the close button, so no focus ring flashes on mouse open
            panel.focus({ preventScroll: true });
            requestAnimationFrame(() => dialog.classList.add('is-open'));
        },

        close() {
            if (!dialog.open) return;
            dialog.classList.remove('is-open');
            dialog.classList.add('is-closing');
            document.documentElement.classList.remove('is-scroll-locked');
            closeTimer = setTimeout(() => {
                dialog.classList.remove('is-closing');
                dialog.close();
                returnFocus?.focus?.({ preventScroll: true });
                returnFocus = null;
            }, config.dialog.closeMs);
        }
    };
    return api;
}
