/**
 * Deterministic randomness and smooth noise.
 *
 * Pure functions with no DOM access. Shared by the browser (ink backdrop
 * mountains) and the Node brush generator (tools/brush/stroke.js), so a given
 * seed gives the same result in both.
 */

/** Small deterministic PRNG, so every build gives the same marks. */
export function mulberry32(seed) {
    return function () {
        seed |= 0;
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function hash(seed, i, j = 0) {
    let h = Math.imul(seed | 0, 374761393) ^ Math.imul(i | 0, 668265263) ^ Math.imul(j | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}

/** Smoothstep easing on [0, 1]. */
export const smooth = f => f * f * (3 - 2 * f);

/** Smooth 1D value noise in [0, 1]. */
export function noise1D(seed) {
    return x => {
        const i = Math.floor(x);
        const s = smooth(x - i);
        return hash(seed, i) * (1 - s) + hash(seed, i + 1) * s;
    };
}

/** Smooth 2D value noise in [0, 1]. */
export function noise2D(seed) {
    return (x, y) => {
        const xi = Math.floor(x);
        const yi = Math.floor(y);
        const sx = smooth(x - xi);
        const sy = smooth(y - yi);
        const a = hash(seed, xi, yi);
        const b = hash(seed, xi + 1, yi);
        const c = hash(seed, xi, yi + 1);
        const d = hash(seed, xi + 1, yi + 1);
        return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
    };
}
