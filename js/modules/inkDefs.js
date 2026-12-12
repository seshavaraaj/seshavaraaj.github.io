/**
 * Injects the shared SVG filters (used from CSS as `filter: url(#ink-rough)`)
 * and the fixed ink-wash mountain backdrop.
 *
 * CSS filter references must point at an element in the same document, so the
 * filters cannot live in an external .svg file (Chrome ignores those).
 *
 * feDisplacementMap moves whole pixels without anti-aliasing, so each one is
 * followed by a small feGaussianBlur to smooth the stair-stepped edges.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const FILTERS = `
    <filter id="ink-rough" x="-3%" y="-3%" width="106%" height="106%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" result="warp"/>
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="0.6"/>
    </filter>
    <filter id="ink-brush" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="9" result="warp"/>
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.6" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="0.35"/>
    </filter>
    <filter id="ink-wash" x="-2%" y="-10%" width="104%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="2" result="warp"/>
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="22" xChannelSelector="R" yChannelSelector="G" result="shape"/>
        <feGaussianBlur in="shape" stdDeviation="1.2"/>
    </filter>
    <linearGradient id="mist" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="1"/>
        <stop offset="0.55" stop-color="#fff" stop-opacity="0.85"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="mist-mask" maskContentUnits="objectBoundingBox">
        <rect width="1" height="1" fill="url(#mist)"/>
    </mask>
`;

/** Small deterministic PRNG so the mountains look the same on every visit. */
function mulberry32(seed) {
    return function () {
        seed |= 0;
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Builds a ridge line by midpoint displacement and returns a closed path
 * that fills down to the bottom of the viewBox.
 */
function ridgePath({ width, height, base, roughness, peaks, seed }) {
    const rand = mulberry32(seed);
    const segments = 64;
    const points = new Array(segments + 1);
    points[0] = base + (rand() - 0.5) * roughness;
    points[segments] = base + (rand() - 0.5) * roughness;

    let step = segments;
    let amp = roughness;
    while (step > 1) {
        const half = step / 2;
        for (let i = half; i < segments; i += step) {
            points[i] = (points[i - half] + points[i + half]) / 2 + (rand() - 0.5) * amp;
        }
        step = half;
        amp *= 0.55;
    }

    // A few tall peaks, like distant sumi-e mountains
    peaks.forEach(([at, lift, spread]) => {
        for (let i = 0; i <= segments; i++) {
            const d = (i / segments - at) / spread;
            points[i] -= lift * Math.exp(-d * d);
        }
    });

    const dx = width / segments;
    let d = `M0 ${height} L0 ${points[0].toFixed(1)}`;
    for (let i = 1; i <= segments; i++) {
        const x = i * dx;
        const prevX = (i - 1) * dx;
        const cx = (prevX + x) / 2;
        d += ` Q${prevX.toFixed(1)} ${points[i - 1].toFixed(1)} ${cx.toFixed(1)} ${((points[i - 1] + points[i]) / 2).toFixed(1)}`;
    }
    d += ` L${width} ${points[segments].toFixed(1)} L${width} ${height} Z`;
    return d;
}

function buildBackdrop() {
    const width = 1440;
    const height = 400;
    const layers = [
        { cls: 'mountain-far', base: 210, roughness: 60, seed: 11, peaks: [[0.18, 120, 0.07], [0.72, 90, 0.09]] },
        { cls: 'mountain-mid', base: 270, roughness: 50, seed: 23, peaks: [[0.42, 80, 0.08], [0.9, 70, 0.06]] },
        { cls: 'mountain-near', base: 330, roughness: 36, seed: 37, peaks: [[0.08, 40, 0.06], [0.6, 46, 0.1]] }
    ];

    const paths = layers.map(layer =>
        `<path class="${layer.cls}" d="${ridgePath({ width, height, ...layer })}" filter="url(#ink-wash)" mask="url(#mist-mask)"/>`
    ).join('');

    const wrapper = document.createElement('div');
    wrapper.className = 'ink-backdrop';
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMax slice" focusable="false">${paths}</svg>`;
    return wrapper;
}

export function injectInkDefs({ backdrop = true } = {}) {
    if (document.getElementById('ink-rough')) return;

    const defs = document.createElementNS(SVG_NS, 'svg');
    defs.setAttribute('class', 'ink-defs');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('focusable', 'false');
    defs.innerHTML = `<defs>${FILTERS}</defs>`;
    document.body.prepend(defs);

    if (backdrop) {
        defs.after(buildBackdrop());
    }
}
