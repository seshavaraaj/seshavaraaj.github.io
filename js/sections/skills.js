import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { inkSection } from '../components/section.js';

/** Skill groups, each a list of chips brushed onto the paper. */
export function renderSkills(section, { groups }) {
    return inkSection(section,
        el('div', { className: 'skills__grid' }, groups.map(group =>
            el('div', { className: 'skills__group' },
                el('h3', { className: 'skills__heading', text: group.title }),
                el('ul', { className: 'skills__list' }, group.items.map(item =>
                    el('li', { className: 'chip' },
                        item.icon && icon(item.icon, { className: `chip__icon chip__icon--${item.icon}` }),
                        el('span', { text: item.label })
                    )
                ))
            )
        ))
    );
}
