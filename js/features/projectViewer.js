import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { findProject, projectImages } from '../core/projects.js';
import { watchRoute, leaveRoute } from '../core/router.js';
import { createDialog } from '../components/dialog.js';
import { createGallery } from '../components/gallery.js';

/**
 * Opens a project in a dialog whenever the URL is #/projects/<id>, on every
 * screen size (full-screen sheet on phones). Closing leaves the route, so the
 * browser Back button and shared links behave as expected.
 */
export function startProjectViewer(projectsData) {
    let enteredFromPage = false;
    let firstRun = true;

    const dialog = createDialog({ onRequestClose: () => leaveRoute(enteredFromPage) });

    watchRoute(route => {
        const isProjectRoute = route?.name === 'project';
        const project = isProjectRoute ? findProject(projectsData, route.id) : null;
        if (isProjectRoute && !project) {
            // Unknown or stale link: drop it quietly
            leaveRoute(false);
            return;
        }
        if (project) {
            enteredFromPage = !firstRun;
            show(dialog, project);
        } else {
            dialog.close();
        }
        firstRun = false;
    });
}

function show(dialog, project) {
    const images = projectImages(project);

    dialog.title.textContent = project.title;
    dialog.body.replaceChildren(
        images.length ? createGallery(images, project.title) : null,
        el('p', { className: 'dialog__description', text: project.description })
    );
    dialog.footer.replaceChildren(
        el('button', {
            className: 'btn btn--ghost',
            text: 'Close',
            attrs: { type: 'button' },
            on: { click: dialog.requestClose }
        }),
        project.link && el('a', {
            className: 'btn',
            attrs: { href: project.link, target: '_blank', rel: 'noopener' }
        }, ...linkContent(project.link))
    );
    dialog.open();
}

/** Icon and label for a project's external link, by the site it points to. */
function linkContent(href) {
    const host = new URL(href, location.href).hostname;
    return host === 'github.com' || host.endsWith('.github.com')
        ? [icon('github', { size: 16 }), 'View on GitHub']
        : [icon('itch', { size: 16 }), 'Visit on Itch.io'];
}
