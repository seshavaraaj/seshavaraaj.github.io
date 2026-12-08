import { config } from './config.js';
import { injectInkDefs } from './modules/inkDefs.js';
import { ThemeManager } from './modules/theme.js';
import { TypewriterEffect } from './modules/typewriter.js';
import { ProjectsManager } from './modules/projectsManager.js';
import { TabManager } from './modules/tabs.js';
import { ScrollAnimations } from './modules/scrollAnimations.js';
import { setCurrentYear } from './modules/currentYear.js';

class Portfolio {
    constructor() {
        this.modules = {};
    }

    async initialize() {
        injectInkDefs();
        setCurrentYear();

        this.modules.theme = new ThemeManager();
        this.modules.theme.initialize();

        this.modules.typewriter = new TypewriterEffect(
            config.typewriter.elementId,
            config.typewriter.titles,
            config.typewriter.typingSpeed,
            config.typewriter.deletingSpeed
        );
        this.modules.typewriter.start();

        this.modules.tabManager = new TabManager();

        // Cards must exist before scroll animations attach to them
        this.modules.projectsManager = new ProjectsManager();
        await this.modules.projectsManager.initialize();

        this.modules.scrollAnimations = new ScrollAnimations();
    }
}

const start = () => new Portfolio().initialize();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
} else {
    start();
}
