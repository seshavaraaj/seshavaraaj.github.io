/**
 * Entry point for index.html. Loads the content files, renders the page in
 * the order data/site.json lists its sections, then starts the behaviours.
 */
import { el } from './core/dom.js';
import { loadContent } from './core/content.js';
import { ThemeManager } from './core/theme.js';
import { injectInkDefs } from './components/inkDefs.js';
import { revealOnScroll, revealOnSectionLinks } from './components/reveal.js';
import { renderHeader } from './sections/header.js';
import { renderHero } from './sections/hero.js';
import { renderProjects } from './sections/projects.js';
import { renderExperience } from './sections/experience.js';
import { renderSkills } from './sections/skills.js';
import { renderContact } from './sections/contact.js';
import { renderFooter } from './sections/footer.js';
import { startProjectViewer } from './features/projectViewer.js';
import { startCvViewer } from './features/cvViewer.js';
import { isSectionHash } from './core/router.js';

/** Section id in data/site.json -> renderer. Add a section: write a renderer, list it here and in site.json. */
const SECTION_RENDERERS = {
    projects: (section, content) => renderProjects(section, content.projects),
    experience: (section, content) => renderExperience(section, content.experience),
    skills: (section, content) => renderSkills(section, content.skills),
    contact: (section, content) => renderContact(section, content.site)
};

async function start() {
    // Reload opens at the top too, not where the page was last scrolled
    window.history.scrollRestoration = 'manual';
    injectInkDefs();
    const theme = new ThemeManager();
    const main = document.getElementById('main');

    let content;
    try {
        content = await loadContent();
    } catch (error) {
        console.error(error);
        main.replaceChildren(el('p', { className: 'load-error', text: 'Sorry, the page could not be loaded. Please refresh to try again.' }));
        return;
    }

    const { site } = content;
    const sections = site.sections.map(section => {
        const render = SECTION_RENDERERS[section.id];
        if (!render) throw new Error(`No renderer for section "${section.id}"`);
        return render(section, content);
    });

    main.before(renderHeader(site, theme));
    main.replaceChildren(renderHero(site), ...sections);
    main.after(renderFooter(site));

    revealOnScroll(main.querySelectorAll('.ink-panel'), { inner: true });
    revealOnScroll(main.querySelectorAll('.project-card'), { stagger: true });
    revealOnSectionLinks();
    startProjectViewer(content.projects);
    startCvViewer(site);
    startAtTop();
}

/**
 * Every load opens on the hero with the nav in view: a leftover section anchor
 * (#projects after clicking a nav link) is dropped instead of jumped to.
 * Project routes (#/projects/<id>) are left for the viewer.
 */
function startAtTop() {
    const { hash, pathname, search } = window.location;
    if (isSectionHash(hash)) window.history.replaceState(null, '', pathname + search);
    window.scrollTo({ top: 0, behavior: 'instant' });
}

start();
