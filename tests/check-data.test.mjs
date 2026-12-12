import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { validateContent, spriteIds, KNOWN_SECTIONS } from '../tools/check-data.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const json = path => JSON.parse(read(path));
const content = () => ({
    site: json('data/site.json'),
    experience: json('data/experience.json'),
    skills: json('data/skills.json'),
    projects: json('data/projects.json')
});
const env = {
    fileExists: path => existsSync(new URL(`../${path}`, import.meta.url)),
    iconIds: spriteIds(read('assets/icons.svg'))
};

test('the real content files are valid', () => {
    assert.deepEqual(validateContent(content(), env), []);
});

test('problems are reported', () => {
    const c = content();
    c.projects.projects.push({ ...c.projects.projects[0] });             // duplicate id
    c.projects.projects.push({ id: 'Bad Id', category: 'nope', title: 'x', description: 'y' });
    c.skills.groups[0].items.push({ label: 'X', icon: 'no-such-icon' });
    c.site.sections.push({ id: 'blog', title: 'Blog' });
    const problems = validateContent(c, env).join('\n');
    assert.match(problems, /duplicate id/);
    assert.match(problems, /lower-case/);
    assert.match(problems, /category "nope"/);
    assert.match(problems, /no-such-icon/);
    assert.match(problems, /unknown section id "blog"/);
});

test('KNOWN_SECTIONS matches the renderers in js/main.js', () => {
    const block = read('js/main.js').match(/SECTION_RENDERERS = \{([\s\S]*?)\n\};/)[1];
    const keys = [...block.matchAll(/^\s+(\w+):/gm)].map(m => m[1]);
    assert.deepEqual(keys.sort(), [...KNOWN_SECTIONS].sort());
});
