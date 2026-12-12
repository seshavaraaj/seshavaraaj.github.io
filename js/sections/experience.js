import { el } from '../core/dom.js';
import { inkSection } from '../components/section.js';

/** Education and work experience side by side, each a brushed timeline (newest first). */
export function renderExperience(section, { education, experience }) {
    return inkSection(section,
        el('div', { className: 'experience__grid' },
            column('Education', education),
            column('Experience', experience)
        )
    );
}

function column(heading, entries) {
    return el('div', { className: 'experience__column' },
        el('h3', { className: 'experience__heading', text: heading }),
        el('ol', { className: 'timeline' }, entries.map(entry =>
            el('li', { className: 'timeline__item' },
                el('div', { className: 'timeline__meta' },
                    el('span', { className: 'timeline__title', text: entry.title }),
                    el('span', { className: 'timeline__time', text: entry.time })
                ),
                el('p', { className: 'timeline__org', text: entry.org }),
                entry.description && el('p', { className: 'timeline__desc', text: entry.description })
            )
        ))
    );
}
