/**
 * Entry point for index.html. Loads the content files, renders the page in
 * the order data/site.json lists its sections, then starts the behaviours.
 */
import { el } from './core/dom.js';
import { loadContent } from './core/content.js';
import { ThemeManager } from './core/theme.js';
import { injectInkDefs } from './components/inkDefs.js';
import { revealOnScroll } from './components/reveal.js';
import { renderHeader } from './sections/header.js';
import { renderHero } from './sections/hero.js';
import { renderProjects } from './sections/projects.js';
import { renderExperience } from './sections/experience.js';
import { renderSkills } from './sections/skills.js';
import { renderContact } from './sections/contact.js';
import { renderFooter } from './sections/footer.js';
import { startProjectViewer } from './features/projectViewer.js';

/** Section id in data/site.json -> renderer. Add a section: write a renderer, list it here and in site.json. */
const SECTION_RENDERERS = {
    projects: (section, content) => renderProjects(section, content.projects),
    experience: (section, content) => renderExperience(section, content.experience),
    skills: (section, content) => renderSkills(section, content.skills),
    contact: (section, content) => renderContact(section, content.site)
};

async function start() {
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

    revealOnScroll(main.querySelectorAll('.ink-panel'));
    revealOnScroll(main.querySelectorAll('.project-card'), { stagger: true });
    startProjectViewer(content.projects);
    jumpToInitialAnchor();
}

/** Content arrives after load, so the browser's own jump to #section missed it. */
function jumpToInitialAnchor() {
    const { hash } = window.location;
    if (!/^#[\w-]+$/.test(hash)) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
}

start();
