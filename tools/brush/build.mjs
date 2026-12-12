/**
 * Writes the generated brush assets into assets/brush/.
 *
 *   node tools/brush/build.mjs            write every asset, print sizes
 *   node tools/brush/build.mjs --report   also print bristle coverage per tenth of each stroke
 *
 * The output is deterministic: running it twice gives identical files.
 * No build step is needed on GitHub Pages; the generated SVGs are committed.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assets, coverageChecks } from './specs.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = join(root, 'assets', 'brush');
mkdirSync(outDir, { recursive: true });

let total = 0;
for (const [name, build] of Object.entries(assets)) {
    const svg = build();
    writeFileSync(join(outDir, name), svg);
    total += svg.length;
    console.log(`${name.padEnd(24)} ${(svg.length / 1024).toFixed(1).padStart(6)} KB`);
}
console.log(`${'total'.padEnd(24)} ${(total / 1024).toFixed(1).padStart(6)} KB`);

if (process.argv.includes('--report')) {
    console.log('\nInk coverage per tenth of the stroke (centre bristles | edge bristles):');
    for (const [name, make] of Object.entries(coverageChecks)) {
        const { on, u, samples } = make().bristleMap;
        const cells = [];
        for (let d = 0; d < 10; d++) {
            const j0 = Math.round((d / 10) * samples);
            const j1 = Math.round(((d + 1) / 10) * samples);
            let c = 0, cn = 0, e = 0, en = 0;
            on.forEach((row, i) => {
                const edge = Math.abs(u[i]) > 0.6;
                for (let j = j0; j < j1; j++) {
                    if (edge) { e += row[j]; en++; } else { c += row[j]; cn++; }
                }
            });
            const pc = cn ? Math.round((100 * c) / cn) : '-';
            const pe = en ? Math.round((100 * e) / en) : '-';
            cells.push(`${String(pc).padStart(3)}|${String(pe).padEnd(3)}`);
        }
        console.log(`${name.padEnd(16)} ${cells.join(' ')}`);
    }
}
