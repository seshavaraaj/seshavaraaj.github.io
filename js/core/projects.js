/**
 * Pure helpers over the shape of data/projects.json:
 *   { categories: [{ id, label }], projects: [{ id, category, title, ... }] }
 */

/** Categories in file order, each with its projects in file order. */
export function groupByCategory({ categories, projects }) {
    return categories.map(category => ({
        ...category,
        projects: projects.filter(project => project.category === category.id)
    }));
}

/** The project with this id, or null. */
export function findProject({ projects }, id) {
    return projects.find(project => project.id === id) ?? null;
}

/** Thumbnail first, then screenshots, without duplicates. */
export function projectImages(project) {
    const all = [project.thumbnail, ...(project.images ?? [])].filter(Boolean);
    return [...new Set(all)];
}

/** Image used on the project card. */
export function coverImage(project) {
    return project.thumbnail || project.images?.[0] || '';
}
