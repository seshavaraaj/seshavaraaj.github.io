import { el } from '../core/dom.js';
import { CV_HASH } from '../core/router.js';
import { linkButton } from '../components/button.js';
import { inkSection } from '../components/section.js';

export function renderContact(section, site) {
    return inkSection({ ...section, className: 'contact' },
        el('div', { className: 'contact__links' }, site.contact.map(link => linkButton({
            label: link.label,
            href: link.kind === 'cv' ? CV_HASH : link.href,
            icon: link.icon
        })))
    );
}
