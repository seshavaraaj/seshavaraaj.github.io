import { el } from '../core/dom.js';
import { assetUrl } from '../core/paths.js';
import { linkButton } from '../components/button.js';
import { inkSection } from '../components/section.js';

export function renderContact(section, site) {
    return inkSection({ ...section, className: 'contact' },
        el('div', { className: 'contact__links' }, site.contact.map(link => linkButton({
            label: link.label,
            href: link.kind === 'cv' ? assetUrl(site.cv) : link.href,
            download: link.kind === 'cv',
            icon: link.icon
        })))
    );
}
