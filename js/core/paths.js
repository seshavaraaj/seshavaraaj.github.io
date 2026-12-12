/**
 * Turns a repo-relative asset path from the data files (e.g.
 * "data/Images/x/thumbnail.png") into a root-relative URL. Absolute URLs and
 * root-relative paths pass through unchanged.
 */
export function assetUrl(path) {
    if (!path) return '';
    if (/^(https?:)?\/\//.test(path) || path.startsWith('/')) return path;
    return '/' + encodeURI(path);
}
