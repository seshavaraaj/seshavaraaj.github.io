import { el } from '../core/dom.js';
import { assetUrl } from '../core/paths.js';
import { watchRoute, leaveRoute } from '../core/router.js';
import { createDialog } from '../components/dialog.js';
import { linkButton } from '../components/button.js';
import { createPdfPages } from '../components/pdfPages.js';

/**
 * Shows the CV in a dialog whenever the URL is #/cv, so visitors read it on
 * the site before choosing to download it. The pages are drawn on first open
 * and kept for later opens. Closing leaves the route, like the project viewer.
 */
export function startCvViewer(site) {
    const cvUrl = assetUrl(site.cv);
    let enteredFromPage = false;
    let firstRun = true;
    let filled = false;

    const dialog = createDialog({
        className: 'dialog--cv',
        onRequestClose: () => leaveRoute(enteredFromPage)
    });

    watchRoute(route => {
        if (route?.name === 'cv') {
            enteredFromPage = !firstRun;
            if (!filled) fill(dialog, site, cvUrl);
            filled = true;
            dialog.open();
        } else {
            dialog.close();
        }
        firstRun = false;
    });
}

function fill(dialog, site, cvUrl) {
    dialog.title.textContent = 'Curriculum Vitae';
    dialog.body.replaceChildren(createPdfPages(cvUrl, {
        label: `${site.name} CV`,
        loadingText: 'Unrolling the scroll…',
        errorText: 'The CV could not be shown here. You can still download it below.'
    }));
    dialog.footer.replaceChildren(
        el('button', {
            className: 'btn btn--ghost',
            text: 'Close',
            attrs: { type: 'button' },
            on: { click: dialog.requestClose }
        }),
        linkButton({ label: 'Download CV', href: cvUrl, icon: 'download', download: true })
    );
}
