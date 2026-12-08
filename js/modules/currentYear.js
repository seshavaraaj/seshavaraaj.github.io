/** Fills every [data-current-year] element with this year. */
export function setCurrentYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll('[data-current-year]').forEach(el => {
        el.textContent = year;
    });
}
