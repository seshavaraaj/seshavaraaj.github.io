/**
 * Procedural sumi-e brush marks, built as plain SVG path data.
 *
 * Pure functions with no DOM access. The Node build script
 * (tools/brush/build.mjs) and the browser preview (tools/brush/preview.html)
 * both use this module, so a tuned stroke looks the same in both.
 *
 * The stroke model follows how a real brush leaves ink:
 * - A brush is a row of bristles across the stroke. Each bristle has its own
 *   ink load, and the edge bristles hold less, so they run dry first.
 * - Ink is used up along the stroke, faster where the brush moves fast and on
 *   the outer side of a curve. The head stays solid; the tail dries out.
 * - A bristle leaves ink only while its load is above a threshold. The
 *   threshold wobbles slowly along the stroke and is shared by the bristles
 *   of one tuft, so the white gaps (kasure) are long streaks running with the
 *   stroke, and dry tufts split apart.
 * - Paper grain nudges the threshold, so a nearly dry bristle skips here and
 *   there, which speckles the edges of the streaks.
 * - A wet bristle is wide enough to fuse with its neighbours into solid ink;
 *   as it dries it narrows to a single hair, and every run ends in a point.
 */

/* ---------- Random and noise ---------- */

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

const smooth = f => f * f * (3 - 2 * f);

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

/** Two octaves of 1D noise, still in [0, 1]. */
function fbm1D(seed) {
    const a = noise1D(seed);
    const b = noise1D(seed + 101);
    return x => (a(x) * 2 + b(x * 2.3)) / 3;
}

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Geometry helpers ---------- */

const fmt = v => {
    const r = Math.round(v * 10) / 10;
    return Object.is(r, -0) ? '0' : String(r);
};

/** Ramer-Douglas-Peucker simplification of an open polyline. */
function simplify(points, tolerance) {
    if (points.length < 3 || tolerance <= 0) return points;
    const keep = new Uint8Array(points.length);
    keep[0] = keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    const tol2 = tolerance * tolerance;
    while (stack.length) {
        const [s, e] = stack.pop();
        const [ax, ay] = points[s];
        const [bx, by] = points[e];
        const dx = bx - ax;
        const dy = by - ay;
        const len2 = dx * dx + dy * dy || 1e-9;
        let maxD = -1;
        let idx = -1;
        for (let i = s + 1; i < e; i++) {
            const [px, py] = points[i];
            const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
            const qx = ax + t * dx - px;
            const qy = ay + t * dy - py;
            const d2 = qx * qx + qy * qy;
            if (d2 > maxD) { maxD = d2; idx = i; }
        }
        if (maxD > tol2) {
            keep[idx] = 1;
            stack.push([s, idx], [idx, e]);
        }
    }
    return points.filter((_, i) => keep[i]);
}

/**
 * A closed polygon as path data. Ink shapes are wound one way and holes
 * (orient = -1) the other, so overlapping ink unites under the nonzero rule.
 */
export function polygonPath(points, orient = 1) {
    if (points.length < 3) return '';
    let area = 0;
    for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        area += ax * by - bx * ay;
    }
    if (area * orient < 0) points = points.slice().reverse();
    let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`;
    for (let i = 1; i < points.length; i++) d += `L${fmt(points[i][0])} ${fmt(points[i][1])}`;
    return d + 'Z';
}

/** Samples a centre line into points with unit tangents and normals. */
function sampleLine(center, n) {
    const pts = [];
    for (let j = 0; j <= n; j++) pts.push(center(j / n));
    let length = 0;
    const frames = pts.map((p, j) => {
        const a = pts[Math.max(0, j - 1)];
        const b = pts[Math.min(n, j + 1)];
        let tx = b[0] - a[0];
        let ty = b[1] - a[1];
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;
        if (j > 0) length += Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1]);
        return { x: p[0], y: p[1], tx, ty, nx: -ty, ny: tx, s: length };
    });
    return { frames, length };
}

/* ---------- Opacity buckets ---------- */

/** Collects polygons by fill opacity, so each opacity becomes one <path>. */
export class InkLayers {
    constructor() {
        this.buckets = new Map();
    }

    add(alpha, d) {
        if (!d) return;
        const key = Math.round(Math.min(1, Math.max(0.05, alpha)) * 20) / 20;
        if (!this.buckets.has(key)) this.buckets.set(key, []);
        this.buckets.get(key).push(d);
    }

    merge(other) {
        for (const [k, list] of other.buckets) {
            if (!this.buckets.has(k)) this.buckets.set(k, []);
            this.buckets.get(k).push(...list);
        }
        return this;
    }

    /** SVG <path> elements, lightest first. */
    toPaths({ fillRule } = {}) {
        const rule = fillRule ? ` fill-rule="${fillRule}"` : '';
        return [...this.buckets.keys()].sort((a, b) => a - b).map(k => {
            const op = k >= 1 ? '' : ` fill-opacity="${k}"`;
            return `<path${op}${rule} d="${this.buckets.get(k).join('')}"/>`;
        }).join('');
    }
}

/* ---------- Width profiles ---------- */

/**
 * Width along a stroke, as a fraction of `body`:
 * a pressed knot at the entry (kihitsu), the travelling body (sohitsu),
 * then the exit (shuhitsu): 'kasure' (keeps width, ink runs out),
 * 'harai' (lifts to a point), or 'tome' (presses, then stops).
 */
export function widthProfile({
    body,
    knot = 1.22,
    knotAt = 0.05,
    entry = 0.86,
    knotLength = 0.1,
    sag = 0.06,
    end = 'kasure',
    endLength = 0.3,
    endWidth = 0.82,
    seed = 1,
    wobble = 0.04
}) {
    const n = noise1D(seed + 77);
    return t => {
        // Knot: a quick swell at the entry that settles into the body
        const k = t < knotAt
            ? lerp(entry, knot, smooth(t / knotAt))
            : lerp(knot, 1, smooth(clamp01((t - knotAt) / knotLength)));
        // Fast mid stroke is slightly thinner
        const s = 1 - sag * Math.sin(Math.PI * clamp01(t));
        let e = 1;
        const u = clamp01((t - (1 - endLength)) / endLength);
        if (end === 'harai') e = Math.pow(1 - u, 0.75) * (1 - 0.15 * u) + 0.02;
        else if (end === 'kasure') e = lerp(1, endWidth, smooth(u));
        else if (end === 'tome') e = 1 + 0.12 * Math.sin(Math.PI * clamp01((u - 0.4) / 0.6));
        const w = 1 + (n(t * 6) - 0.5) * 2 * wobble;
        return body * k * s * e * w;
    };
}

/* ---------- The brush stroke ---------- */

/**
 * Builds one stroke and returns its InkLayers.
 * `center(t)` gives the stroke centre line for t in [0, 1] (roughly even speed);
 * `width(t)` gives the full stroke width there.
 */
export function stroke(spec) {
    const {
        center,
        width,
        samples = 120,
        bristles = 12,
        tuftSize = [3, 6],
        ink = 1,
        edgeInk = 0.35,
        inkJitter = 0.08,
        rateJitter = 0.5,
        depletion = 0.6,
        dryStart = 0,
        speed = () => 1,
        outerSide = 0,
        curveDry = 0,
        threshold = 0.42,
        tuftNoise = 0.12,
        tuftFreq = 3,
        hairNoise = 0.06,
        hairFreq = 7,
        grain = 0.05,
        grainScale = 1.4,
        wetRange = 0.22,
        spread = 0.22,
        tuftSplit = 0.9,
        wander = 0.3,
        wanderFreq = 4,
        minRun = 3,
        fuse = 1.45,
        hair = 0.6,
        clump = 0.55,
        head = { length: 0.1, slant: 0.55, round: 0.42 },
        tailCap = null,
        strays = 0,
        strayRange = [0.55, 1],
        bleed = 0,
        alpha = { head: 1, wet: 1, dry: 0.82, edge: 1 },
        tolerance = 0.12,
        seed = 1
    } = spec;

    const rand = mulberry32(seed);
    const n = samples;
    const { frames } = sampleLine(center, n);
    const widths = frames.map((_, j) => Math.max(0.01, width(j / n)));
    const grainAt = noise2D(seed + 13);
    const layers = new InkLayers();

    // Ink use along the stroke: faster brush and firmer contact use more
    const cum = new Float64Array(n + 1);
    const maxW = Math.max(...widths);
    for (let j = 1; j <= n; j++) {
        const t = j / n;
        const contact = 0.55 + 0.45 * (widths[j] / maxW);
        const active = t > dryStart ? 1 : 0;
        cum[j] = cum[j - 1] + active * speed(t) * contact;
    }
    const cumMax = cum[n] || 1;
    for (let j = 0; j <= n; j++) cum[j] /= cumMax;

    // Bristles, grouped in tufts that share their gaps
    const B = bristles;
    const tufts = [];
    for (let i = 0; i < B;) {
        const size = Math.round(lerp(tuftSize[0], tuftSize[1], rand()));
        tufts.push({ from: i, to: Math.min(B, i + size), noise: fbm1D(seed + 1000 + tufts.length) });
        i += size;
    }
    const brs = [];
    tufts.forEach(tuft => {
        const mid = -1 + (tuft.from + tuft.to) / B;
        const push = mid * 0.9 + (rand() - 0.5) * 0.6;
        for (let i = tuft.from; i < tuft.to; i++) {
            const u = -1 + (2 * i + 1) / B + (rand() - 0.5) * (0.5 / B);
            brs.push({
                u,
                tuft,
                push,
                tuftU: mid,
                thick: 0.75 + rand() * 0.5,
                load: ink * (1 - edgeInk * u * u) * (1 - inkJitter + inkJitter * rand()),
                hairN: noise1D(seed + 3000 + i),
                wanderN: noise1D(seed + 5000 + i),
                tone: (rand() - 0.5) * 0.06,
                // Each bristle runs dry at its own rate, so hairs end staggered
                dryMul: (1 + curveDry * u * outerSide) * (1 - rateJitter / 2 + rateJitter * rand())
            });
        }
    });

    // Pass 1: where each bristle leaves ink, and how wet it is there
    const wet = brs.map(() => new Float64Array(n + 1));
    const on = brs.map(() => new Uint8Array(n + 1));
    brs.forEach((b, i) => {
        for (let j = 0; j <= n; j++) {
            const t = j / n;
            const f = frames[j];
            const load = b.load * (1 - depletion * cum[j] * b.dryMul);
            const th = threshold
                + tuftNoise * (b.tuft.noise(t * tuftFreq) - 0.5) * 2
                + hairNoise * (b.hairN(t * hairFreq) - 0.5) * 2
                + grain * (grainAt(f.x / grainScale, f.y / grainScale) - 0.5) * 2;
            const m = load - th;
            on[i][j] = m > 0 ? 1 : 0;
            wet[i][j] = clamp01(m / wetRange);
        }
        // Drop specks shorter than minRun: a bristle run is a streak, not a dot
        let s = -1;
        for (let j = 0; j <= n + 1; j++) {
            const v = j <= n ? on[i][j] : 0;
            if (v && s < 0) s = j;
            if (!v && s >= 0) {
                if (j - s < minRun) for (let k = s; k < j; k++) on[i][k] = 0;
                s = -1;
            }
        }
    });

    // Mean dryness at each sample: dry tufts spread and split apart
    const meanDry = new Float64Array(n + 1);
    for (let j = 0; j <= n; j++) {
        let acc = 0;
        for (let i = 0; i < B; i++) acc += on[i][j] ? wet[i][j] : 0;
        meanDry[j] = 1 - acc / B;
    }

    const offsetAt = (b, j) => {
        const W = widths[j];
        const spacing = W / B;
        const d = meanDry[j];
        // Drying hairs stick together in clumps, opening white gaps between them
        const u = lerp(b.u, b.tuftU, clump * d);
        return u * (W / 2) * (1 + spread * d)
            + b.push * d * spacing * tuftSplit
            + (b.wanderN((j / n) * wanderFreq) - 0.5) * 2 * wander * spacing;
    };

    // Pass 2: one tapered polygon per run of ink
    const step = frames[n].s / n || 1;
    brs.forEach((b, i) => {
        let s = -1;
        for (let j = 0; j <= n + 1; j++) {
            const v = j <= n ? on[i][j] : 0;
            if (v && s < 0) s = j;
            if (!v && s >= 0) {
                emitRun(b, i, s, j - 1);
                s = -1;
            }
        }
    });

    function emitRun(b, i, s, e) {
        const left = [];
        const right = [];
        const tone = [];
        for (let j = s; j <= e; j++) {
            const f = frames[j];
            const W = widths[j];
            const spacing = W / B;
            const w = wet[i][j];
            // Wet hairs always overlap their neighbours (wet ink has no gaps);
            // only drying hairs show their own thickness.
            let hw = (spacing / 2) * lerp(hair * b.thick, fuse + 0.3, w);
            // Bristle tips are pointed: taper each run end over ~2.5 spacings
            // (only briefly at the very head, which the solid knot covers).
            const taperLen = Math.max(1, (2.5 * spacing) / step);
            hw *= Math.sqrt(clamp01((j - s + 0.5) / (s > 0 ? taperLen : taperLen * 0.4)));
            if (e < n || !tailCap) hw *= Math.sqrt(clamp01((e - j + 0.5) / taperLen));
            const off = offsetAt(b, j);
            left.push([f.x + f.nx * (off + hw), f.y + f.ny * (off + hw)]);
            right.push([f.x + f.nx * (off - hw), f.y + f.ny * (off - hw)]);
            // Wet ink is dark, dry ink greyer; wet edge hairs carry the tide line
            let a = lerp(alpha.dry, alpha.wet, w) + b.tone * (1 - w);
            if (Math.abs(b.u) > 0.78) a = lerp(a, alpha.edge, w);
            tone.push(Math.round(Math.min(1, a) * 20) / 20);
        }
        if (left.length < 2) return;
        // Split the run where its tone changes, so a dry tail does not grey a wet start
        let c0 = 0;
        for (let k = 1; k <= tone.length; k++) {
            if (k < tone.length && (tone[k] === tone[c0] || k - c0 < 4)) continue;
            const L = left.slice(c0, k + (k < tone.length ? 1 : 0));
            const R = right.slice(c0, k + (k < tone.length ? 1 : 0));
            if (L.length >= 2) layers.add(tone[c0], polygonPath(simplify(L, tolerance).concat(simplify(R, tolerance).reverse())));
            c0 = k;
        }
    }

    // Solid head knot (kihitsu): pooled ink, never dry
    if (head) {
        layers.add(alpha.head, capPolygon(frames, widths, n, { shrink: 1 + 0.8 / B, ...head }, false));
        if (bleed > 0) addBleed(frames, widths, n, head, bleed, rand, layers);
    }
    if (tailCap) layers.add(alpha.head, capPolygon(frames, widths, n, { shrink: 1 + 0.8 / B, ...tailCap }, true));

    // Stray hairs that leave the body where the brush is dry
    for (let k = 0; k < strays; k++) {
        const side = rand() < 0.5 ? -1 : 1;
        const u = side * (1.02 + rand() * 0.22);
        const t0 = lerp(strayRange[0], strayRange[1] - 0.12, rand());
        const t1 = Math.min(strayRange[1], t0 + 0.04 + rand() * 0.1);
        const wn = noise1D(seed + 9000 + k);
        const left = [];
        const right = [];
        const j0 = Math.round(t0 * n);
        const j1 = Math.round(t1 * n);
        for (let j = j0; j <= j1; j++) {
            const f = frames[j];
            const W = widths[j];
            const spacing = W / B;
            const along = (j - j0) / Math.max(1, j1 - j0);
            const hw = spacing * 0.22 * Math.sqrt(Math.sin(Math.PI * along));
            const off = u * (W / 2) * (1 + spread * meanDry[j]) + (wn(along * 3) - 0.5) * spacing * 1.5;
            left.push([f.x + f.nx * (off + hw), f.y + f.ny * (off + hw)]);
            right.push([f.x + f.nx * (off - hw), f.y + f.ny * (off - hw)]);
        }
        if (left.length > 2) layers.add(alpha.dry, polygonPath(simplify(left, tolerance).concat(simplify(right, tolerance).reverse())));
    }

    // Which bristle inked which sample: lets the build report coverage
    layers.bristleMap = { on, u: brs.map(b => b.u), samples: n };
    return layers;
}

/**
 * Solid polygon over the first (or last) part of the stroke with a rounded,
 * slanted cap: the brush tip enters at about 45 degrees, so one corner of the
 * entry sticks out and the other is rounded.
 */
function capPolygon(frames, widths, n, { length = 0.1, slant = 0.55, round = 0.42, shrink = 1.02 }, atEnd) {
    const J = Math.max(2, Math.round(length * n));
    const idx = [];
    for (let k = 0; k <= J; k++) idx.push(atEnd ? n - k : k);
    const dir = atEnd ? -1 : 1;
    const side = (k, sign) => {
        const j = idx[k];
        const f = frames[j];
        // Fade the width out at the inner end so the cap blends into the bristles
        const fade = 1 - 0.25 * smooth(clamp01((k / J - 0.6) / 0.4));
        const hw = (widths[j] / 2) * shrink * fade;
        return [f.x + f.nx * hw * sign, f.y + f.ny * hw * sign];
    };
    const f0 = frames[idx[0]];
    const w0 = widths[idx[0]] * shrink;
    const tx = f0.tx * dir;
    const ty = f0.ty * dir;
    const cap = [];
    for (let a = -90; a <= 90; a += 15) {
        const r = (a * Math.PI) / 180;
        const v = Math.sin(r);
        const back = Math.cos(r) * round * w0;
        const fwd = slant * v * (w0 / 2);
        cap.push([
            f0.x + f0.nx * v * (w0 / 2) + tx * (fwd - back),
            f0.y + f0.ny * v * (w0 / 2) + ty * (fwd - back)
        ]);
    }
    const plus = [];
    const minus = [];
    // The slant moves each cap corner along the stroke; start that side's
    // outline past its corner, or the outline folds back into a little foot.
    const s0 = frames[idx[0]].s;
    const skip = sign => Math.max(0, slant * sign * (w0 / 2));
    for (let k = 0; k <= J; k++) {
        const along = Math.abs(frames[idx[k]].s - s0);
        if (along >= skip(1) || k === J) plus.push(side(k, 1));
        if (along >= skip(-1) || k === J) minus.push(side(k, -1));
    }
    // minus side inward to outward, cap from -n to +n, plus side outward to inward
    return polygonPath([...minus.reverse(), ...cap, ...plus]);
}

/** Nijimi: short fibres of ink wicking out of the wet head into the paper. */
function addBleed(frames, widths, n, head, count, rand, layers) {
    const J = Math.max(2, Math.round((head.length || 0.1) * n * 1.4));
    for (let k = 0; k < count; k++) {
        const j = Math.floor(rand() * J);
        const f = frames[j];
        const sign = rand() < 0.5 ? -1 : 1;
        const hw = widths[j] / 2;
        const len = hw * (0.12 + rand() * 0.28);
        const ang = (rand() - 0.5) * 1.1;
        const ox = f.nx * sign;
        const oy = f.ny * sign;
        const dx = ox * Math.cos(ang) - oy * Math.sin(ang);
        const dy = ox * Math.sin(ang) + oy * Math.cos(ang);
        const bx = f.x + ox * hw * 0.92;
        const by = f.y + oy * hw * 0.92;
        const th = hw * 0.035 + 0.15;
        layers.add(0.4, polygonPath([
            [bx - f.tx * th * 2, by - f.ty * th * 2],
            [bx + dx * len, by + dy * len],
            [bx + f.tx * th * 2, by + f.ty * th * 2]
        ]));
    }
}

/* ---------- Ink blots ---------- */

/**
 * A drop or splash of ink: a wobbly round blot with fibre fingers at the rim,
 * a darker rim (pigment rides the water to the edge), satellite droplets and,
 * for splashes, flung streaks.
 */
export function blot({
    cx, cy, r,
    wobble = 0.08,
    wobbleFreq = 5,
    fingers = 18,
    fingerLength = 0.12,
    rim = 0.14,
    alpha = { body: 0.9, rim: 1 },
    droplets = 0,
    dropletSpread = [1.15, 1.6],
    flung = 0,
    seed = 1,
    points = 96
}) {
    const rand = mulberry32(seed);
    const n1 = noise1D(seed + 1);
    const n2 = noise1D(seed + 2);
    const layers = new InkLayers();
    // Noise sampled on a loop, so the outline closes without a seam
    const loop = (fn, t, f) => lerp(fn(t * f), fn((t - 1) * f), smooth(t));
    const radiusAt = a => {
        const t = a / (Math.PI * 2);
        const w = loop(n1, t, wobbleFreq) * 0.7 + loop(n2, t, wobbleFreq * 3) * 0.3;
        return r * (1 + (w - 0.5) * 2 * wobble);
    };
    const outline = s => {
        const pts = [];
        for (let k = 0; k < points; k++) {
            const a = (k / points) * Math.PI * 2;
            const rr = radiusAt(a) * s;
            pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        return pts;
    };
    const outer = outline(1);
    layers.add(alpha.body, polygonPath(outer));
    if (rim > 0 && alpha.rim > alpha.body) {
        // Ring between the outline and a slightly smaller copy, drawn reversed
        layers.add(alpha.rim, polygonPath(outer) + polygonPath(outline(1 - rim), -1));
    }
    for (let k = 0; k < fingers; k++) {
        const a = rand() * Math.PI * 2;
        const rr = radiusAt(a);
        const len = r * fingerLength * (0.4 + rand());
        const th = r * 0.016 * (0.5 + rand());
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const bend = (rand() - 0.5) * 0.5;
        const bx = cx + ca * rr * 0.97;
        const by = cy + sa * rr * 0.97;
        const tipA = a + bend * (len / r);
        layers.add(alpha.finger ?? 0.6, polygonPath([
            [bx - sa * th, by + ca * th],
            [bx + Math.cos(tipA) * len, by + Math.sin(tipA) * len],
            [bx + sa * th, by - ca * th]
        ]));
    }
    for (let k = 0; k < droplets; k++) {
        const a = rand() * Math.PI * 2;
        const d = r * lerp(dropletSpread[0], dropletSpread[1], rand());
        const dr = r * (0.03 + rand() * rand() * 0.11);
        const sub = blot({
            cx: cx + Math.cos(a) * d,
            cy: cy + Math.sin(a) * d,
            r: dr,
            wobble: 0.12,
            fingers: 0,
            rim: 0,
            alpha: { body: alpha.rim, rim: alpha.rim },
            seed: seed * 31 + k,
            points: 18
        });
        layers.merge(sub);
    }
    for (let k = 0; k < flung; k++) {
        // A teardrop thrown outward: thin at the blot, round at its far end
        const a = rand() * Math.PI * 2;
        const d0 = radiusAt(a) * 0.9;
        const len = r * (0.25 + rand() * 0.45);
        const w = r * (0.025 + rand() * 0.035);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        // Half-width grows from nothing at the blot to a round drop at the tip
        const capT = Math.min(0.45, (1.2 * w) / len);
        const hwAt = t => (t < 1 - capT
            ? w * Math.pow(t / (1 - capT), 1.5)
            : w * Math.sqrt(Math.max(0, 1 - Math.pow((t - (1 - capT)) / capT, 2))));
        const side1 = [];
        const side2 = [];
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const hw = hwAt(t);
            const p = d0 + len * t;
            side1.push([cx + ca * p - sa * hw, cy + sa * p + ca * hw]);
            side2.push([cx + ca * p + sa * hw, cy + sa * p - ca * hw]);
        }
        const pts = side1.concat(side2.reverse());
        layers.add(alpha.rim, polygonPath(pts));
    }
    return layers;
}

/* ---------- Seal impression ---------- */

/**
 * A hanko stamp: an evenly inked rounded square with slightly chipped edges
 * and small voids where the paper texture did not take the paste.
 * Returns path data meant for fill-rule="evenodd".
 */
export function stamp({
    x, y, w, h,
    radius = 6,
    chip = 0.9,
    voids = 0.07,
    voidScale = 2.2,
    seed = 1,
    perimeterStep = 1.2
}) {
    const rand = mulberry32(seed);
    const edgeN = noise1D(seed + 5);
    const grainN = noise2D(seed + 9);
    // Rounded-rect perimeter, sampled evenly
    const pts = [];
    const r = radius;
    const segs = [
        [x + r, y, x + w - r, y],
        null, [x + w, y + r, x + w, y + h - r],
        null, [x + w - r, y + h, x + r, y + h],
        null, [x, y + h - r, x, y + r],
        null
    ];
    const corners = [
        [x + w - r, y + r, -90],
        [x + w - r, y + h - r, 0],
        [x + r, y + h - r, 90],
        [x + r, y + r, 180]
    ];
    let c = 0;
    segs.forEach(seg => {
        if (seg) {
            const [x0, y0, x1, y1] = seg;
            const len = Math.hypot(x1 - x0, y1 - y0);
            const m = Math.max(2, Math.round(len / perimeterStep));
            for (let k = 0; k < m; k++) pts.push([lerp(x0, x1, k / m), lerp(y0, y1, k / m), (y1 - y0) / len, -(x1 - x0) / len]);
        } else {
            const [ccx, ccy, start] = corners[c++];
            const m = Math.max(3, Math.round((Math.PI * r) / 2 / perimeterStep));
            for (let k = 0; k < m; k++) {
                const a = ((start + (90 * k) / m) * Math.PI) / 180;
                pts.push([ccx + Math.cos(a) * r, ccy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
            }
        }
    });
    // Push the edge in and out a little, with a few sharper chips
    const chips = [];
    for (let k = 0; k < 7; k++) chips.push([rand(), 0.006 + rand() * 0.012, 0.6 + rand() * 1.2]);
    const outline = pts.map(([px, py, nx, ny], k) => {
        const t = k / pts.length;
        let d = (edgeN(t * 40) - 0.5) * chip;
        chips.forEach(([at, wdt, depth]) => {
            const dd = Math.min(Math.abs(t - at), 1 - Math.abs(t - at));
            if (dd < wdt) d -= depth * (1 - dd / wdt);
        });
        return [px + nx * d, py + ny * d];
    });
    let d = polygonPath(outline);
    // Voids: thresholded paper grain, a little denser toward the edge
    const cell = voidScale;
    for (let gy = y + cell; gy < y + h - cell; gy += cell) {
        for (let gx = x + cell; gx < x + w - cell; gx += cell) {
            const edgeDist = Math.min(gx - x, x + w - gx, gy - y, y + h - gy) / (Math.min(w, h) / 2);
            const g = grainN(gx / (cell * 1.7), gy / (cell * 1.7)) * 0.65 + rand() * 0.35;
            const limit = 1 - voids * (1.6 - edgeDist);
            if (g > limit) {
                const vr = cell * (0.18 + rand() * 0.32);
                const vx = gx + (rand() - 0.5) * cell * 0.8;
                const vy = gy + (rand() - 0.5) * cell * 0.8;
                const hole = [];
                const m = 6;
                for (let k = 0; k < m; k++) {
                    const a = (k / m) * Math.PI * 2 + rand() * 0.6;
                    const rr = vr * (0.6 + rand() * 0.6);
                    hole.push([vx + Math.cos(a) * rr, vy + Math.sin(a) * rr]);
                }
                d += polygonPath(hole, -1);
            }
        }
    }
    return d;
}

/* ---------- Centre-line helpers ---------- */

/** A straight line with a gentle bow and a little hand wobble. */
export function lineCenter({ x0, y0, x1, y1, bow = 0, wobble = 0, seed = 1 }) {
    const n = noise1D(seed + 55);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    return t => {
        const off = bow * Math.sin(Math.PI * t) + (n(t * 3) - 0.5) * 2 * wobble;
        return [x0 + dx * t + nx * off, y0 + dy * t + ny * off];
    };
}

/** An arc that may drift in radius: the centre line of an enso. */
export function arcCenter({ cx, cy, r0, r1 = r0, start, sweep, wobble = 0, seed = 1 }) {
    const n = noise1D(seed + 66);
    return t => {
        const a = ((start + sweep * t) * Math.PI) / 180;
        const r = lerp(r0, r1, t) + (n(t * 5) - 0.5) * 2 * wobble;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
}

/** Wraps path elements into a standalone SVG document. */
export function svgDocument({ viewBox, body, stretch = false, id }) {
    const par = stretch ? ' preserveAspectRatio="none"' : '';
    const inner = id ? `<g id="${id}" fill="currentColor">${body}</g>` : body;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${par}>${inner}</svg>\n`;
}
