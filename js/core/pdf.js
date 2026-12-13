import { config } from '../config.js';

/**
 * Loads PDF.js from the CDN (config.pdf) the first time it is needed and opens
 * PDF files with it. No UI here: js/components/pdfPages.js draws the pages.
 */

let libPromise = null;

/** The PDF.js module, imported once. A failed import is retried on the next call. */
export function loadPdfLib() {
    libPromise ??= import(config.pdf.lib).then(lib => {
        lib.GlobalWorkerOptions.workerSrc = config.pdf.worker;
        return lib;
    });
    libPromise.catch(() => { libPromise = null; });
    return libPromise;
}

/** @returns {Promise<{ lib: object, doc: object }>} the module and the opened PDFDocumentProxy */
export async function openPdf(url) {
    const lib = await loadPdfLib();
    const doc = await lib.getDocument({ url }).promise;
    return { lib, doc };
}

/**
 * Scale that makes a page fill the box width, never larger than maxScale.
 * @param {number} pageWidth   page width at scale 1, in CSS pixels
 * @param {number} boxWidth    available width, in CSS pixels
 * @param {number} maxScale
 */
export function fitScale(pageWidth, boxWidth, maxScale) {
    if (!(pageWidth > 0) || !(boxWidth > 0)) return 1;
    return Math.min(boxWidth / pageWidth, maxScale);
}

/** Canvas pixels per CSS pixel: the screen's ratio, at least 1, at most max. */
export function pixelRatio(devicePixelRatio, max) {
    return Math.min(Math.max(devicePixelRatio || 1, 1), max);
}
