import { config } from '../config.js';
import { el } from '../core/dom.js';
import { openPdf, fitScale, pixelRatio } from '../core/pdf.js';

/** Link annotations in the PDF become real links only for these schemes. */
const SAFE_LINK = /^(https?:|mailto:|tel:)/i;

/**
 * Every page of a PDF, drawn as paper sheets that fill the container width.
 * Each sheet has the page on a canvas, a transparent text layer (select,
 * copy, find in page) and the PDF's own web links on top.
 * Pages are redrawn when the container width changes.
 * Styles: css/components/pdf-pages.css.
 *
 * @param {string} url
 * @param {object} [options]
 * @param {string} [options.label]        names the document in page labels, e.g. "CV"
 * @param {string} [options.loadingText]
 * @param {string} [options.errorText]
 */
export function createPdfPages(url, {
    label = 'Document',
    loadingText = 'Loading…',
    errorText = 'Sorry, this document could not be shown.'
} = {}) {
    const status = el('p', { className: 'pdf-pages__status', attrs: { role: 'status' }, text: loadingText });
    const root = el('div', { className: 'pdf-pages is-loading', attrs: { 'aria-busy': 'true' } }, status);

    let lib = null;
    let sheets = [];
    let boxWidth = 0;
    let drawnWidth = 0;
    let resizeTimer = 0;

    const draw = () => {
        if (!sheets.length || boxWidth <= 0 || boxWidth === drawnWidth) return;
        drawnWidth = boxWidth;
        for (const sheet of sheets) drawSheet(lib, sheet, boxWidth).catch(error => console.error(error));
    };

    // Width 0 while the dialog is closed: nothing is drawn until it is shown again
    new ResizeObserver(([entry]) => {
        boxWidth = Math.floor(entry.contentRect.width);
        clearTimeout(resizeTimer);
        if (drawnWidth === 0) draw();
        else resizeTimer = setTimeout(draw, config.pdf.resizeDebounceMs);
    }).observe(root);

    openPdf(url)
        .then(async opened => {
            lib = opened.lib;
            const { doc } = opened;
            const pages = await Promise.all(Array.from({ length: doc.numPages }, (_, i) => doc.getPage(i + 1)));
            sheets = await Promise.all(pages.map((page, i) => createSheet(page, `${label}, page ${i + 1} of ${pages.length}`)));
            root.replaceChildren(...sheets.map(sheet => sheet.node));
            root.classList.remove('is-loading');
            root.removeAttribute('aria-busy');
            draw();
        })
        .catch(error => {
            console.error(error);
            status.textContent = errorText;
            root.classList.replace('is-loading', 'is-error');
            root.removeAttribute('aria-busy');
        });

    return root;
}

/** One paper sheet with its space reserved from the page size, before anything is drawn. */
async function createSheet(page, pageLabel) {
    const base = page.getViewport({ scale: 1 });
    const node = el('div', {
        className: 'pdf-pages__page',
        style: {
            'aspect-ratio': `${base.width} / ${base.height}`,
            'max-width': `${base.width * config.pdf.maxScale}px`
        }
    });
    return { page, base, node, pageLabel, links: await linkLayer(page, base), task: null };
}

/** Draws into a fresh canvas and text layer, then swaps them in, so a redraw never flashes blank. */
async function drawSheet(lib, sheet, width) {
    const { page, base, node } = sheet;
    sheet.task?.cancel();

    const scale = fitScale(base.width, width, config.pdf.maxScale);
    const viewport = page.getViewport({ scale });
    const ratio = pixelRatio(window.devicePixelRatio, config.pdf.maxPixelRatio);
    const canvas = el('canvas', {
        className: 'pdf-pages__canvas',
        attrs: {
            width: Math.floor(viewport.width * ratio),
            height: Math.floor(viewport.height * ratio),
            role: 'img',
            'aria-label': sheet.pageLabel
        }
    });

    const task = page.render({
        canvas,
        canvasContext: canvas.getContext('2d'),
        viewport,
        transform: ratio === 1 ? null : [ratio, 0, 0, ratio, 0, 0]
    });
    sheet.task = task;
    try {
        await task.promise;
    } catch (error) {
        if (error?.name === 'RenderingCancelledException') return;
        throw error;
    }
    if (sheet.task !== task) return;
    sheet.task = null;

    // PDF.js sizes and places the text spans from this variable
    node.style.setProperty('--total-scale-factor', String(scale));
    const text = el('div', { className: 'pdf-pages__text' });
    node.replaceChildren(canvas, text, sheet.links);
    try {
        await new lib.TextLayer({ textContentSource: page.streamTextContent(), container: text, viewport }).render();
    } catch (error) {
        // The page still reads fine without selectable text
        console.warn('PDF text layer failed', error);
    }
}

/** The page's web links, placed in percent of the page so they need no redraw. */
async function linkLayer(page, base) {
    const annotations = await page.getAnnotations().catch(() => []);
    const links = annotations
        .filter(a => a.subtype === 'Link' && typeof a.url === 'string' && SAFE_LINK.test(a.url))
        .map(a => {
            const [x1, y1] = base.convertToViewportPoint(a.rect[0], a.rect[1]);
            const [x2, y2] = base.convertToViewportPoint(a.rect[2], a.rect[3]);
            const external = /^https?:/i.test(a.url);
            return el('a', {
                className: 'pdf-pages__link',
                attrs: {
                    href: a.url,
                    target: external ? '_blank' : null,
                    rel: external ? 'noopener' : null,
                    'aria-label': a.url.replace(/^(mailto|tel):/i, '')
                },
                style: {
                    left: `${(Math.min(x1, x2) / base.width) * 100}%`,
                    top: `${(Math.min(y1, y2) / base.height) * 100}%`,
                    width: `${(Math.abs(x2 - x1) / base.width) * 100}%`,
                    height: `${(Math.abs(y2 - y1) / base.height) * 100}%`
                }
            });
        });
    return el('div', { className: 'pdf-pages__links' }, links);
}
