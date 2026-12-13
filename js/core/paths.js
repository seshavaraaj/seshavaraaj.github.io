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

/** Image sizes written by tools/images/build.py next to each original. */
export const IMAGE_SIZES = {
    full: '.webp',          // at most 1920 px wide
    thumb: '.thumb.webp'    // 240 px wide, for gallery thumbnails
};

/**
 * The WebP copy of a raster image named in the data files
 * ("data/Images/x/shot.png" -> "data/Images/x/shot.webp"). Other paths, such
 * as absolute URLs or SVGs, pass through unchanged.
 */
export function imagePath(path, size = 'full') {
    if (!path || /^(https?:)?\/\//.test(path)) return path;
    return path.replace(/\.(png|jpe?g)$/i, IMAGE_SIZES[size]);
}

/** URL of the WebP copy of an image named in the data files. */
export function imageUrl(path, size = 'full') {
    return assetUrl(imagePath(path, size));
}
