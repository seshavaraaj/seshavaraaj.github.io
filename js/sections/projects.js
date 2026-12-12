import { el } from '../core/dom.js';
import { assetUrl } from '../core/paths.js';
import { projectHash } from '../core/router.js';
import { groupByCategory, coverImage } from '../core/projects.js';
import { createTabs } from '../components/tabs.js';
import { inkSection } from '../components/section.js';

/**
 * One tab per category, each a grid of project cards. A card is a plain link
 * to the project's route; features/projectViewer.js opens it.
 */
export function renderProjects(section, projectsData) {
    const tabs = groupByCategory(projectsData).map(category => ({
        id: category.id,
        label: category.label,
        panel: category.projects.length
            ? el('div', { className: 'project-grid' }, category.projects.map(projectCard))
            : el('p', { className: 'project-grid__empty', text: 'Coming soon...' })
    }));

    return inkSection(section, createTabs({ label: 'Project categories', idPrefix: section.id, tabs }));
}

function projectCard(project) {
    const cover = coverImage(project);
    return el('a', {
        className: 'project-card',
        attrs: { href: projectHash(project.id), 'aria-label': `${project.title}: open project details` },
        style: cover ? { 'background-image': `url('${assetUrl(cover)}')` } : {}
    },
        el('span', { className: 'project-card__details', attrs: { 'aria-hidden': 'true' } },
            el('span', { className: 'project-card__title', text: project.title }),
            el('span', { className: 'project-card__desc', text: project.description }),
            el('span', { className: 'project-card__cta', text: 'View project →' })
        ),
        // Always-visible title strip: touch screens never see the hover overlay
        el('span', { className: 'project-card__label', attrs: { 'aria-hidden': 'true' }, text: project.title })
    );
}
