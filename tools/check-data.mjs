/**
 * Checks the content files in data/ before you push:
 *   node tools/check-data.mjs
 *
 * Verifies the shape of each file, that ids are unique, that every project
 * category and section exists, that every icon is in assets/icons.svg, and
 * that every image (and its WebP copies, see tools/images/build.py) and the
 * CV exist on disk. Exits 1 on any problem.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { imagePath, IMAGE_SIZES } from '../js/core/paths.js';

/** Section ids js/main.js knows how to render. Keep in step with SECTION_RENDERERS. */
export const KNOWN_SECTIONS = ['projects', 'experience', 'skills', 'contact'];

/**
 * @param {{site: object, experience: object, skills: object, projects: object}} content
 * @param {object} env
 * @param {(path: string) => boolean} env.fileExists   repo-relative path exists
 * @param {Set<string>} env.iconIds                    ids in the icon sprite
 * @returns {string[]} problems, empty when all is well
 */
export function validateContent({ site, experience, skills, projects }, { fileExists, iconIds }) {
    const problems = [];
    const need = (ok, message) => { if (!ok) problems.push(message); };
    const isText = value => typeof value === 'string' && value.trim() !== '';
    const checkIcon = (id, where) => need(!id || iconIds.has(id), `${where}: icon "${id}" is not in assets/icons.svg`);
    const checkFile = (path, where) => need(fileExists(path), `${where}: file not found: ${path}`);

    // site.json
    need(isText(site?.name), 'site.json: "name" is required');
    need(isText(site?.cv), 'site.json: "cv" is required');
    if (isText(site?.cv)) checkFile(site.cv, 'site.json cv');
    need(Array.isArray(site?.hero?.roles) && site.hero.roles.length > 0, 'site.json: hero.roles needs at least one role');
    need(isText(site?.hero?.about), 'site.json: hero.about is required');
    for (const [i, section] of (site?.sections ?? []).entries()) {
        const where = `site.json sections[${i}]`;
        need(KNOWN_SECTIONS.includes(section.id), `${where}: unknown section id "${section.id}" (known: ${KNOWN_SECTIONS.join(', ')})`);
        need(isText(section.title), `${where}: "title" is required`);
        checkIcon(section.icon, where);
    }
    for (const [i, link] of [...(site?.hero?.actions ?? []), ...(site?.contact ?? [])].entries()) {
        need(isText(link.label), `site.json link ${i}: "label" is required`);
        need(link.kind === 'cv' || isText(link.href), `site.json link "${link.label}": needs "href" or "kind": "cv"`);
        checkIcon(link.icon, `site.json link "${link.label}"`);
    }

    // experience.json
    for (const key of ['education', 'experience']) {
        need(Array.isArray(experience?.[key]), `experience.json: "${key}" must be a list`);
        for (const [i, entry] of (experience?.[key] ?? []).entries()) {
            for (const field of ['title', 'time', 'org']) {
                need(isText(entry[field]), `experience.json ${key}[${i}]: "${field}" is required`);
            }
        }
    }

    // skills.json
    for (const [i, group] of (skills?.groups ?? []).entries()) {
        need(isText(group.title), `skills.json groups[${i}]: "title" is required`);
        for (const item of group.items ?? []) {
            need(isText(item.label), `skills.json groups[${i}]: every item needs a "label"`);
            checkIcon(item.icon, `skills.json "${item.label}"`);
        }
    }

    // projects.json
    const categoryIds = new Set((projects?.categories ?? []).map(category => category.id));
    need(categoryIds.size > 0, 'projects.json: "categories" needs at least one category');
    const seen = new Set();
    for (const [i, project] of (projects?.projects ?? []).entries()) {
        const where = `projects.json "${project.id ?? `#${i}`}"`;
        need(/^[a-z0-9-]+$/.test(project.id ?? ''), `${where}: "id" must be lower-case letters, digits and dashes`);
        need(!seen.has(project.id), `${where}: duplicate id`);
        seen.add(project.id);
        need(categoryIds.has(project.category), `${where}: category "${project.category}" is not in "categories"`);
        need(isText(project.title), `${where}: "title" is required`);
        need(isText(project.description), `${where}: "description" is required`);
        for (const image of [project.thumbnail, ...(project.images ?? [])].filter(Boolean)) {
            if (!fileExists(image)) {
                checkFile(image, where);
                continue;
            }
            // The site shows the WebP copies; tools/images/build.py writes them
            for (const size of Object.keys(IMAGE_SIZES)) {
                const copy = imagePath(image, size);
                need(copy === image || fileExists(copy),
                    `${where}: ${copy} is missing, run: python tools/images/build.py`);
            }
        }
    }

    return problems;
}

/** Ids of every <symbol> in the sprite text. */
export function spriteIds(svgText) {
    return new Set([...svgText.matchAll(/<symbol[^>]*\bid="([^"]+)"/g)].map(match => match[1]));
}

function main() {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..');
    const read = path => readFileSync(join(root, path), 'utf8');
    const problems = [];
    const content = {};
    for (const name of ['site', 'experience', 'skills', 'projects']) {
        try {
            content[name] = JSON.parse(read(`data/${name}.json`));
        } catch (error) {
            problems.push(`data/${name}.json: ${error.message}`);
        }
    }
    if (problems.length === 0) {
        problems.push(...validateContent(content, {
            fileExists: path => existsSync(join(root, path)),
            iconIds: spriteIds(read('assets/icons.svg'))
        }));
    }

    if (problems.length) {
        console.error(`${problems.length} problem(s) in data/:\n- ${problems.join('\n- ')}`);
        process.exit(1);
    }
    console.log('data/ OK');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
