import { config } from '../config.js';

/**
 * Loads every content file in parallel. Rejects if any file is missing or
 * not valid JSON, so the page can show one clear error.
 * @returns {Promise<{site: object, experience: object, skills: object, projects: object}>}
 */
export async function loadContent(files = config.dataFiles) {
    const entries = await Promise.all(
        Object.entries(files).map(async ([key, path]) => [key, await fetchJson(path)])
    );
    return Object.fromEntries(entries);
}

async function fetchJson(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response.json();
}
