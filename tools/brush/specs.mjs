/**
 * One entry per brush asset. Each `build()` returns the SVG document text.
 * Sizes are in the units of the asset's viewBox, chosen close to the size the
 * asset is shown at, so bristles stay about a CSS pixel wide.
 */
import {
    stroke, blot, stamp, widthProfile, lineCenter, arcCenter,
    svgDocument, InkLayers, polygonPath
} from './stroke.js';
import { mulberry32 } from '../../js/lib/random.js';

/* Horizontal stroke written left to right, ending in dry-brush kasure. */
function swash({ w, h, body, bristles, seed, dryStart = 0.32, depletion = 0.8 }) {
    const y = h / 2;
    return stroke({
        center: lineCenter({ x0: h * 0.45, y0: y + h * 0.04, x1: w - h * 0.3, y1: y - h * 0.06, bow: -h * 0.06, wobble: h * 0.03, seed }),
        width: widthProfile({ body, knot: 1.28, knotAt: 0.03, knotLength: 0.08, end: 'kasure', endLength: 0.4, endWidth: 0.9, seed }),
        samples: 160,
        bristles,
        tuftSize: [2, 4],
        ink: 1,
        edgeInk: 0.42,
        depletion,
        dryStart,
        speed: t => 0.6 + 0.8 * t,
        threshold: 0.34,
        tuftNoise: 0.1,
        tuftFreq: 4,
        hairNoise: 0.07,
        hairFreq: 9,
        grain: 0.05,
        grainScale: 0.9,
        wander: 0.25,
        head: { length: 0.07, slant: 0.7, round: 0.35 },
        strays: 2,
        strayRange: [0.62, 0.98],
        seed
    });
}

/* Vertical stroke: rounded knot at the top, then a long harai taper (suspended needle). */
function vline({ w, h, seed }) {
    const x = w / 2;
    return stroke({
        center: lineCenter({ x0: x, y0: 3, x1: x - 0.4, y1: h - 3, bow: 0.6, wobble: 0.25, seed }),
        width: widthProfile({ body: w * 0.5, knot: 1.4, knotAt: 0.008, knotLength: 0.03, sag: 0.08, end: 'harai', endLength: 0.14, seed }),
        samples: 260,
        bristles: 6,
        tuftSize: [2, 3],
        edgeInk: 0.4,
        depletion: 0.75,
        dryStart: 0.55,
        threshold: 0.34,
        tuftNoise: 0.1,
        tuftFreq: 9,
        hairNoise: 0.06,
        hairFreq: 18,
        grain: 0.04,
        grainScale: 1.6,
        wander: 0.2,
        wanderFreq: 9,
        minRun: 4,
        head: { length: 0.012, slant: 0.5, round: 0.55 },
        seed
    });
}

/*
 * Broad horizontal stroke (一) behind buttons and chips, cut into three pieces:
 * the entry knot and the dry tail keep their proportions at any width, and
 * only the plain, wet middle stretches. Same anatomy as the swash: angled
 * pressed knot, straight body, ink running dry at the exit (kasure).
 */
// inkEnd: where the dry tail's ink actually stops (measured). The tail piece
// is cut there, so its right edge is the stroke's visible end, not empty paper.
const BROAD = { L: 600, H: 64, head: 46, tail: 74, inkEnd: 571 };
function broad({ seed }) {
    const { L, H, tail } = BROAD;
    const dryFrom = (L - tail + 8) / L;
    // A fully pressed broad brush lands as one blunt, rounded, slanted end;
    // a separate knot swell only shows as lumps at this thickness.
    const body = H * 0.64;
    const width = widthProfile({ body, knot: 1.0, entry: 1.0, knotAt: 0.012, knotLength: 0.2, sag: 0.05, end: 'kasure', endLength: tail / L, endWidth: 0.9, wobble: 0.008, seed });
    return stroke({
        center: lineCenter({ x0: 19, y0: H / 2 + 0.5, x1: L - 5, y1: H / 2 - 1.5, seed }),
        width,
        samples: 300,
        bristles: 30,
        tuftSize: [3, 6],
        edgeInk: 0.45,
        depletion: 1.35,
        dryStart: dryFrom,
        threshold: 0.32,
        tuftNoise: 0.09,
        tuftFreq: 24,
        hairNoise: 0.05,
        hairFreq: 50,
        grain: 0.04,
        grainScale: 1.2,
        wander: 0.2,
        wanderFreq: 12,
        tolerance: 0.3,
        head: { length: 0.05, slant: 0.5, round: 0.42 },
        strays: 1,
        strayRange: [dryFrom + 0.02, 1],
        seed
    });
}

function broadPieces(seed) {
    const { L, H, head, tail, inkEnd } = BROAD;
    const body = broad({ seed }).toPaths();
    return {
        head: svgDocument({ viewBox: `0 0 ${head} ${H}`, body, stretch: true }),
        body: svgDocument({ viewBox: `${head} 0 ${L - head - tail} ${H}`, body, stretch: true }),
        tail: svgDocument({ viewBox: `${L - tail} 0 ${inkEnd - (L - tail)} ${H}`, body, stretch: true })
    };
}

/*
 * Image frame: the picture looks painted on with a wide flat brush (hake),
 * in overlapping left-to-right passes. Heads make a blunt left edge, the dry
 * tails fray the right edge, and the outer hairs rough up top and bottom.
 */
function frame({ w, h, seed }) {
    const rand = mulberry32(seed);
    const layers = new InkLayers();
    const passes = 6;
    const pitch = (h - 8) / passes;
    for (let p = 0; p < passes; p++) {
        const yc = 4 + pitch * (p + 0.5) + (rand() - 0.5) * 2;
        const x0 = 4 + rand() * 2;
        const x1 = w - 3 - rand() * 4;
        layers.merge(stroke({
            center: lineCenter({ x0, y0: yc, x1, y1: yc + (rand() - 0.5) * 3, bow: (rand() - 0.5) * 3, wobble: 0.8, seed: seed + p }),
            width: widthProfile({ body: pitch * 1.7, knot: 1.02, entry: 1, knotAt: 0.02, knotLength: 0.05, sag: 0.02, end: 'kasure', endLength: 0.1, endWidth: 0.97, wobble: 0.02, seed: seed + p }),
            samples: 150,
            bristles: 26,
            tuftSize: [3, 6],
            edgeInk: 0.3,
                depletion: 1.2,
            dryStart: 0.86,
            speed: t => 0.5 + t,
            threshold: 0.3,
            tuftNoise: 0.09,
            hairNoise: 0.05,
            grain: 0.04,
            wander: 0.35,
            head: { length: 0.03, slant: 0, round: 0.03 },
            alpha: { head: 1, wet: 1, dry: 1, edge: 1 },
            tolerance: 0.22,
            seed: seed * 7 + p
        }));
    }
    // Solid core, so the picture is never broken inside the painted edges
    layers.add(1, polygonPath([[12, 10], [w - 26, 10], [w - 26, h - 10], [12, h - 10]]));
    return layers;
}

/* Rounded loop around the toggle track, ending where it began. */
function trackLoop({ w, h, seed }) {
    const inset = 2.2;
    const r = h / 2 - inset;
    const straight = w - 2 * inset - 2 * r;
    const per = 2 * straight + 2 * Math.PI * r;
    const from = -0.03;
    const to = 1.07;
    const at = s => {
        s = ((s % per) + per) % per;
        const left = inset + r;
        const right = w - inset - r;
        if (s < straight) return [left + s, inset];
        s -= straight;
        if (s < Math.PI * r) {
            const a = -Math.PI / 2 + s / r;
            return [right + Math.cos(a) * r, h / 2 + Math.sin(a) * r];
        }
        s -= Math.PI * r;
        if (s < straight) return [right - s, h - inset];
        s -= straight;
        const a = Math.PI / 2 + s / r;
        return [left + Math.cos(a) * r, h / 2 + Math.sin(a) * r];
    };
    return stroke({
        center: t => at(per * (from + (to - from) * t)),
        width: widthProfile({ body: 2.2, knot: 1.35, knotAt: 0.02, knotLength: 0.06, sag: 0.1, end: 'kasure', endLength: 0.3, seed }),
        samples: 220,
        bristles: 4,
        tuftSize: [2, 2],
        edgeInk: 0.35,
        depletion: 0.9,
        dryStart: 0.6,
        threshold: 0.34,
        tuftNoise: 0.1,
        tuftFreq: 8,
        hairNoise: 0.06,
        hairFreq: 16,
        grain: 0.03,
        wander: 0.2,
        minRun: 4,
        head: { length: 0.02, slant: 0.5, round: 0.5 },
        seed
    });
}

/* The hero enso: heavy blunt start, ink runs dry around the circle, open frayed end. */
function enso({ seed }) {
    return stroke({
        // Starts where the draw mask starts (rotate -60) and ends where it stops (91 %)
        center: arcCenter({ cx: 200, cy: 200, r0: 146, r1: 153, start: -58, sweep: 322, wobble: 2.2, seed }),
        width: widthProfile({ body: 30, knot: 1.32, knotAt: 0.025, knotLength: 0.08, sag: 0.05, end: 'kasure', endLength: 0.45, endWidth: 0.78, wobble: 0.05, seed }),
        samples: 320,
        bristles: 34,
        tuftSize: [3, 7],
        ink: 1,
        edgeInk: 0.38,
        depletion: 1.0,
        dryStart: 0.22,
        speed: t => 0.55 + 0.9 * t,
        // Outer bristles travel further round the circle, so they dry first
        outerSide: -1,
        curveDry: 0.32,
        threshold: 0.33,
        tuftNoise: 0.1,
        tuftFreq: 5,
        hairNoise: 0.07,
        hairFreq: 11,
        grain: 0.05,
        grainScale: 1.6,
        spread: 0.28,
        wander: 0.32,
        head: { length: 0.035, slant: 0.6, round: 0.36 },
        strays: 4,
        strayRange: [0.55, 0.99],
        bleed: 26,
        tolerance: 0.22,
        seed
    });
}

const wrap = (viewBox, layers, opts = {}) =>
    svgDocument({ viewBox, body: layers.toPaths(opts), stretch: opts.stretch, id: opts.id });

/* Panel border pieces: one long stroke per side, cut into head / body / tail. */
function borderSide({ vertical, seed }) {
    const L = 600;
    const T = 8;
    const c = T / 2;
    const layers = stroke({
        center: vertical
            ? lineCenter({ x0: c, y0: 3, x1: c + 0.3, y1: L - 4, wobble: 0.35, seed })
            : lineCenter({ x0: 3, y0: c, x1: L - 4, y1: c + 0.3, wobble: 0.35, seed }),
        width: widthProfile({ body: 2.6, knot: 1.5, knotAt: 0.004, knotLength: 0.02, sag: 0.03, end: 'kasure', endLength: 0.12, endWidth: 0.85, wobble: 0.08, seed }),
        samples: 420,
        bristles: 4,
        tuftSize: [2, 2],
        edgeInk: 0.3,
        depletion: 1,
        dryStart: 0.88,
        threshold: 0.36,
        tuftNoise: 0.13,
        tuftFreq: 26,
        hairNoise: 0.08,
        hairFreq: 50,
        grain: 0.04,
        grainScale: 2,
        wander: 0.25,
        wanderFreq: 30,
        minRun: 5,
        head: { length: 0.008, slant: 0.5, round: 0.55 },
        seed
    });
    const body = layers.toPaths();
    // Head 0-24, body 24-520 (stretched by CSS), tail 520-600
    const box = (a, len) => (vertical ? `0 ${a} ${T} ${len}` : `${a} 0 ${len} ${T}`);
    return {
        head: svgDocument({ viewBox: box(0, 24), body, stretch: true }),
        body: svgDocument({ viewBox: box(24, 496), body, stretch: true }),
        tail: svgDocument({ viewBox: box(520, 80), body, stretch: true })
    };
}

const SEAL = stamp({ x: 5, y: 5, w: 54, h: 54, radius: 7, voids: 0.12, seed: 4 });

export const assets = {
    // Swash viewBoxes are cropped to the ink (measured), so the stroke's ends sit
    // at the box edges and CSS offsets around the text stay symmetric.
    'swash.svg': () => wrap('4 0 436 20', swash({ w: 480, h: 20, body: 10.5, bristles: 12, seed: 11 }), { stretch: true }),
    'swash-short.svg': () => wrap('2 0 100 12', swash({ w: 120, h: 12, body: 6.6, bristles: 7, seed: 5, dryStart: 0.55, depletion: 1.15 }), { stretch: true }),
    'vline.svg': () => wrap('0 0 10 700', vline({ w: 10, h: 700, seed: 3 }), { stretch: true }),
    ...(() => {
        const parts = broadPieces(8);
        return {
            'blob-head.svg': () => parts.head,
            'blob-body.svg': () => parts.body,
            'blob-tail.svg': () => parts.tail
        };
    })(),
    'frame.svg': () => wrap('0 0 300 225', frame({ w: 300, h: 225, seed: 2 }), { stretch: true }),
    'track.svg': () => wrap('0 0 68 34', trackLoop({ w: 68, h: 34, seed: 4 }), { stretch: true }),
    'dot.svg': () => wrap('0 0 40 40', blot({ cx: 20, cy: 20, r: 12.5, wobble: 0.09, fingers: 40, fingerLength: 0.09, rim: 0.1, alpha: { body: 0.93, rim: 1 }, droplets: 2, dropletSpread: [1.2, 1.45], seed: 8 })),
    'splat.svg': () => wrap('0 0 200 200', blot({ cx: 100, cy: 100, r: 76, wobble: 0.06, wobbleFreq: 7, fingers: 46, fingerLength: 0.1, rim: 0, alpha: { body: 1, rim: 1, finger: 1 }, droplets: 16, dropletSpread: [1.08, 1.3], flung: 9, seed: 21 })),
    'sun.svg': () => wrap('0 0 400 400', blot({ cx: 236, cy: 176, r: 74, wobble: 0.035, wobbleFreq: 4, fingers: 34, fingerLength: 0.05, rim: 0.07, alpha: { body: 0.95, rim: 1, finger: 0.5 }, seed: 3, points: 160 }), { id: 'sun' }),
    'enso.svg': () => wrap('0 0 400 400', enso({ seed: 12 }), { id: 'enso' }),
    'seal.svg': () => svgDocument({ viewBox: '0 0 64 64', body: `<path d="${SEAL}"/>` }),
    // Favicon: the same seal, fixed light-theme red, with the brush gamepad
    '../favicon.svg': () => svgDocument({ viewBox: '0 0 64 64', body: `<defs><filter id="brush" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="9" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.6" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="0.3"/></filter></defs><path fill="#b8322a" d="${SEAL}"/><g filter="url(#brush)" transform="translate(32 33.5) scale(0.88) translate(-32 -33.5)"><path fill="#fbf3e6" d="M19 21 H45 C51 21 54 25 55.5 31 L57.6 41 C58.6 46 54.6 48.6 51 45.6 L45.4 40.4 H18.6 L13 45.6 C9.4 48.6 5.4 46 6.4 41 L8.5 31 C10 25 13 21 19 21 Z"/><path fill="#b8322a" d="M18.6 27.6 h3.2 v3.6 h3.6 v3.2 h-3.6 v3.6 h-3.2 v-3.6 h-3.6 v-3.2 h3.6 Z"/><circle cx="43.6" cy="29.6" r="2.4" fill="#b8322a"/><circle cx="48.4" cy="34.6" r="2.4" fill="#b8322a"/></g>` }),
    ...(() => {
        const out = {};
        [['h1', false, 31], ['h2', false, 47], ['v1', true, 59], ['v2', true, 73]].forEach(([name, vertical, seed]) => {
            const parts = borderSide({ vertical, seed });
            out[`border-${name}-head.svg`] = () => parts.head;
            out[`border-${name}-body.svg`] = () => parts.body;
            out[`border-${name}-tail.svg`] = () => parts.tail;
        });
        return out;
    })()
};

/* Strokes whose bristle coverage the build reports (rule checks). */
export const coverageChecks = {
    'swash.svg': () => swash({ w: 480, h: 20, body: 10.5, bristles: 12, seed: 11 }),
    'swash-short.svg': () => swash({ w: 120, h: 12, body: 6.6, bristles: 7, seed: 5, dryStart: 0.55, depletion: 1.15 }),
    'vline.svg': () => vline({ w: 10, h: 700, seed: 3 }),
    'blob (broad).svg': () => broad({ seed: 8 }),
    'enso.svg': () => enso({ seed: 12 }),
    'track.svg': () => trackLoop({ w: 68, h: 34, seed: 4 })
};
