/**
 * Hash routes for things that open over the page.
 *   #/projects/<id>   project viewer
 *   #/cv              CV viewer
 * Plain section anchors (#projects, #contact) are not routes: they scroll as usual.
 */

const PROJECT_ROUTE = /^#\/projects\/([^/]+)$/;
const SECTION_ANCHOR = /^#[\w-]+$/;

/** Link target of every "View CV" button. */
export const CV_HASH = '#/cv';

/** True for a plain section anchor such as #projects (not a route, not empty). */
export function isSectionHash(hash) {
    return SECTION_ANCHOR.test(hash || '');
}

/** @returns {{ name: 'project', id: string } | { name: 'cv' } | null} */
export function parseRoute(hash) {
    if (hash === CV_HASH) return { name: 'cv' };
    const match = PROJECT_ROUTE.exec(hash || '');
    return match ? { name: 'project', id: decodeURIComponent(match[1]) } : null;
}

export function projectHash(id) {
    return `#/projects/${encodeURIComponent(id)}`;
}

/** Calls handler(route) now and on every hash change. */
export function watchRoute(handler) {
    const run = () => handler(parseRoute(window.location.hash));
    window.addEventListener('hashchange', run);
    run();
}

/**
 * Leaves the current route. If the route was entered from this page, going back
 * keeps history tidy (browser Back after closing does not reopen it); if the
 * page was opened straight on the route, the hash is just dropped.
 */
export function leaveRoute(enteredFromPage) {
    if (enteredFromPage) {
        window.history.back();
    } else {
        const { pathname, search } = window.location;
        window.history.replaceState(null, '', pathname + search);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
}
