// Guards the responsive rules written at the top of css/tokens/theme.css.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ALLOWED_WIDTHS = ['30em', '48em', '56em'];

function cssFiles(dir = join(root, 'css')) {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return cssFiles(path);
        return entry.name.endsWith('.css') ? [path] : [];
    });
}

/**
 * Splits CSS into rules, each with the at-rule preludes that enclose it.
 * Enough for this site's plain CSS: no strings containing braces.
 */
export function parseRules(css) {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [];
    const stack = [];
    let start = 0;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '{') {
            stack.push(text.slice(start, i).trim());
            start = i + 1;
        } else if (ch === '}') {
            const prelude = stack.pop();
            if (prelude !== undefined && !prelude.startsWith('@')) {
                rules.push({
                    selector: prelude,
                    body: text.slice(start, i),
                    atRules: stack.filter(p => p.startsWith('@'))
                });
            }
            start = i + 1;
        } else if (ch === ';' && stack.length === 0) {
            start = i + 1;   // top-level @import and the like
        }
    }
    return { rules, atRules: [...text.matchAll(/@(media|container)[^{]*/g)].map(m => m[0].trim()) };
}

export function problemsIn(css) {
    const problems = [];
    const { rules, atRules } = parseRules(css);
    for (const rule of rules) {
        if (rule.selector.includes(':hover') && !rule.atRules.some(a => /^@media\b.*\(hover:\s*hover\)/.test(a))) {
            problems.push(`:hover outside @media (hover: hover): ${rule.selector}`);
        }
        if (/(^|[^a-z-])\d*\.?\d+vh\b/.test(rule.body)) {
            problems.push(`bare vh (use svh, lvh or dvh): ${rule.selector}`);
        }
        if (/(^|,)\s*(html|body)\s*(,|$)/.test(rule.selector) && /overflow-x:\s*hidden/.test(rule.body)) {
            problems.push(`overflow-x: hidden on ${rule.selector} (use clip, fix the overflow)`);
        }
    }
    for (const prelude of atRules.filter(a => a.startsWith('@media'))) {
        if (/(width|height)[^)]*\d+px/.test(prelude)) problems.push(`px in media query: ${prelude}`);
        for (const [, value] of prelude.matchAll(/width\s*[:<>=]+\s*([\d.]+em)/g)) {
            if (!ALLOWED_WIDTHS.includes(value)) problems.push(`breakpoint ${value} not in ${ALLOWED_WIDTHS.join(', ')}: ${prelude}`);
        }
    }
    return problems;
}

test('site CSS follows the responsive rules', () => {
    const problems = cssFiles().flatMap(file =>
        problemsIn(readFileSync(file, 'utf8')).map(p => `${relative(root, file)}: ${p}`));
    assert.deepEqual(problems, []);
});

test('the checker catches each kind of problem', () => {
    const bad = `
        .a:hover { color: red; }
        .b { min-height: 100vh; }
        html { overflow-x: hidden; }
        @media (max-width: 760px) { .c { color: red; } }
        @media (width < 40em) { .d { color: red; } }`;
    const found = problemsIn(bad).join('\n');
    assert.match(found, /:hover outside/);
    assert.match(found, /bare vh/);
    assert.match(found, /overflow-x: hidden/);
    assert.match(found, /px in media query/);
    assert.match(found, /breakpoint 40em/);
});

test('the checker accepts the allowed forms', () => {
    const good = `
        @media (hover: hover) { .a:hover { color: red; } }
        .b { min-height: 100svh; height: 50dvh; }
        html { overflow-x: clip; }
        @media (width < 48em) { .c { color: red; } }
        @media (orientation: landscape) and (max-height: 30em) { .d { color: red; } }
        @container (width < 35rem) { .e { color: red; } }`;
    assert.deepEqual(problemsIn(good), []);
});
