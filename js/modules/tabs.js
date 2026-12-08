import { config } from '../config.js';

/**
 * Accessible tabs (WAI-ARIA tabs pattern): click, or Left/Right/Home/End keys.
 * Panels are shown with the `hidden` attribute.
 */
export class TabManager {
    constructor() {
        this.tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
        this.tabContents = Array.from(document.querySelectorAll('.tab-content'));
        this.setupListeners();
    }

    setupListeners() {
        this.tabButtons.forEach((button, index) => {
            button.tabIndex = button.classList.contains(config.classes.active) ? 0 : -1;
            button.addEventListener('click', () => this.openTab(button));
            button.addEventListener('keydown', (e) => this.handleKey(e, index));
        });
    }

    handleKey(e, index) {
        const last = this.tabButtons.length - 1;
        let target = null;
        if (e.key === 'ArrowRight') target = index === last ? 0 : index + 1;
        else if (e.key === 'ArrowLeft') target = index === 0 ? last : index - 1;
        else if (e.key === 'Home') target = 0;
        else if (e.key === 'End') target = last;
        if (target === null) return;

        e.preventDefault();
        const button = this.tabButtons[target];
        this.openTab(button);
        button.focus();
    }

    openTab(button) {
        const tabName = button.dataset.tab;

        this.tabButtons.forEach(btn => {
            const isActive = btn === button;
            btn.classList.toggle(config.classes.active, isActive);
            btn.setAttribute('aria-selected', String(isActive));
            btn.tabIndex = isActive ? 0 : -1;
        });

        this.tabContents.forEach(panel => {
            const isActive = panel.id === tabName;
            panel.hidden = !isActive;
            panel.classList.toggle(config.classes.active, isActive);
        });
    }
}
