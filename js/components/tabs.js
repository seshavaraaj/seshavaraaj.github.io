import { el } from '../core/dom.js';

/**
 * Accessible tabs (WAI-ARIA tabs pattern): click, or Left/Right/Home/End.
 * The selected tab is marked by aria-selected; panels use the hidden attribute.
 *
 * @param {object} options
 * @param {string} options.label                    accessible name of the tab list
 * @param {string} options.idPrefix                 makes tab/panel ids unique on the page
 * @param {{id: string, label: string, panel: Node}[]} options.tabs
 * @returns {HTMLElement}
 */
export function createTabs({ label, idPrefix, tabs }) {
    const buttons = [];
    const panels = [];

    const select = (index, { focus = false } = {}) => {
        buttons.forEach((button, i) => {
            const selected = i === index;
            button.setAttribute('aria-selected', String(selected));
            button.tabIndex = selected ? 0 : -1;
            panels[i].hidden = !selected;
        });
        if (focus) buttons[index].focus();
    };

    const onKey = (e, index) => {
        const last = buttons.length - 1;
        const target = {
            ArrowRight: index === last ? 0 : index + 1,
            ArrowLeft: index === 0 ? last : index - 1,
            Home: 0,
            End: last
        }[e.key];
        if (target === undefined) return;
        e.preventDefault();
        select(target, { focus: true });
    };

    tabs.forEach((tab, index) => {
        const tabId = `${idPrefix}-tab-${tab.id}`;
        const panelId = `${idPrefix}-panel-${tab.id}`;
        buttons.push(el('button', {
            className: 'tabs__tab',
            text: tab.label,
            attrs: { type: 'button', role: 'tab', id: tabId, 'aria-controls': panelId },
            on: {
                click: () => select(index),
                keydown: e => onKey(e, index)
            }
        }));
        panels.push(el('div', {
            className: 'tabs__panel',
            attrs: { role: 'tabpanel', id: panelId, 'aria-labelledby': tabId, tabindex: 0 }
        }, tab.panel));
    });

    select(0);

    return el('div', { className: 'tabs' },
        el('div', { className: 'tabs__list', attrs: { role: 'tablist', 'aria-label': label } }, buttons),
        panels
    );
}
