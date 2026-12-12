/*
 * Runs in <head> as a classic blocking script, before the first paint, so the
 * page never flashes the wrong theme. Kept tiny and dependency-free.
 * The storage key must match config.theme.storageKey in js/config.js.
 */
(function () {
    var theme = 'light';
    try {
        var saved = localStorage.getItem('theme');
        if (saved === 'light' || saved === 'dark') theme = saved;
        else if (window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark';
    } catch (e) { /* storage blocked: use the default */ }
    document.documentElement.setAttribute('data-theme', theme);
})();
