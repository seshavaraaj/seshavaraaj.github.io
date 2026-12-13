# seshavaraaj.github.io

Personal game-dev portfolio in a sumi-e (Japanese ink brush) style, light and dark.
Plain HTML, CSS and ES modules served by GitHub Pages straight from `main`. There is no build step and nothing to install.

## Run locally

```sh
python -m http.server 8765      # from the repo root, then open http://localhost:8765/
```

Opening `index.html` as a file does not work, because ES modules, `fetch` and the root-relative `/assets/...` URLs need an HTTP server.

## Edit content

All text, links and projects live in `data/`. Edit the JSON, run the check, then push.

| To change | Edit |
|---|---|
| Name, intro, typed roles, CV file, contact links | `data/site.json` |
| Section order, titles, nav labels | `data/site.json` → `sections` (the nav follows this order) |
| Education and jobs (newest first) | `data/experience.json` |
| Skills | `data/skills.json` |
| Projects and project categories (tabs) | `data/projects.json` |

**Add a project:** put the images in `data/Images/<id>/thumbnail/` and `data/Images/<id>/screenshots/`. Then add an entry to `projects` in `data/projects.json`:

```json
{
  "id": "my-game",
  "category": "games",
  "title": "My Game",
  "description": "One paragraph.",
  "link": "https://example.itch.io/my-game",
  "thumbnail": "data/Images/my-game/thumbnail/thumbnail_01.png",
  "images": ["data/Images/my-game/screenshots/screenshots_01.png"]
}
```

`category` must be one of the `categories` ids. The `id` is also the project's link: `/#/projects/my-game`.

**After adding or replacing an image,** make its WebP copies (the site shows these; the JSON keeps naming the PNG). Needs Python with Pillow (`pip install Pillow`):

```sh
python tools/images/build.py   # writes shot.webp (≤1920 px) and shot.thumb.webp (240 px) next to each image
```

Commit the `.webp` files with the images. `node tools/check-data.mjs` fails if a copy is missing.

**Add an icon:** paste a `<symbol id="...">` with its own `viewBox` into `assets/icons.svg`, then use that id as `"icon"` in the data.

**Check before pushing:**

```sh
node tools/check-data.mjs   # shape, unique ids, categories, icons, every image (and its WebP copies) and the CV exist
node --test                 # unit tests (tests/*.test.mjs)
```

## Code layout

```
index.html              shell: head, <main id="main">, noscript fallback
project-details.html    forwards old links (?id=x) to index.html#/projects/x
data/                   content (JSON), images, CV
assets/icons.svg        icon sprite
assets/brush/           GENERATED brush-stroke SVGs: do not edit by hand
js/main.js              entry: load content, render sections in site.json order, start behaviours
js/theme-boot.js        sets the theme in <head> before first paint
js/config.js            behaviour settings (timings, file paths)
js/core/                no UI: dom builder, content loading, router, theme state, project helpers
js/lib/random.js        seeded PRNG and noise (shared with the brush generator)
js/components/          reusable UI: dialog, gallery, tabs, buttons, hanko logo, theme toggle, ...
js/sections/            one renderer per page section: render(data) -> Element
js/features/            projectViewer: opens a project dialog for #/projects/<id>; cvViewer: shows the CV (PDF.js, CDN) for #/cv with a download button
css/main.css            imports, in order: tokens -> base -> components -> features -> sections
css/tokens/             colours, fonts, spacing (theme.css); brush mask URLs (brush.css)
tools/brush/            brush-stroke generator
tools/check-data.mjs    content validator
tests/                  node:test unit tests for the pure modules
```

Conventions:
- Class names are BEM: `block`, `block__element`, `block--modifier`. JS-set states use `is-*` (`is-open`, `is-active`, `is-visible`).
- Every UI piece has a JS file and a CSS file with the same name (`components/gallery.js` ↔ `css/components/gallery.css`).
- Data text is always set with `textContent` (`el()` in `js/core/dom.js`), never as HTML.
- A new page section needs a renderer in `js/sections/`, an entry in `SECTION_RENDERERS` in `js/main.js` and in `KNOWN_SECTIONS` in `tools/check-data.mjs`, and a `sections` entry in `data/site.json`. A test fails if the two lists disagree.

## Responsive rules

The site follows WCAG 2.2 AA for mobile (no sideways scrolling down to 320 px wide, touch targets of at least 44 px on touch screens) and Chrome's "adapt to the form factor" guidance. `tests/css-mobile.test.mjs` fails on a break of the first four rules:

- **Components** size themselves with container queries (`@container`). `.ink-panel`, `.timeline`, `.gallery` and `.site-header` are containers.
- **Viewport media queries** are only for page layout (header, hero, dialog), and only at `30em`, `48em` or `56em`.
- **Hover effects** go inside `@media (hover: hover)`, so a tap never leaves them stuck. Keep the matching `:focus-visible` rule outside it.
- **Heights** use `svh`, `lvh` or `dvh`, never `vh`, because mobile toolbars change the viewport height.
- **Controls** are at least `var(--target-min)` tall: 24 px with a mouse, 44 px on touch.
- **Edges:** the page is drawn under notches (`viewport-fit=cover`). Edge padding uses `--page-pad-left` / `--page-pad-right` and `env(safe-area-inset-*)`.

## Brush strokes

The ink strokes (buttons, panel borders, underlines, enso, seal) are SVGs generated by a bristle model:

```sh
node tools/brush/build.mjs [--report]
```

To change a stroke, edit its spec in `tools/brush/specs.mjs` and re-run the build. Commit the regenerated files in `assets/brush/`. The output is deterministic. `tools/brush/preview.html` shows every asset.

## Cache busting

GitHub Pages lets browsers cache files for about 10 minutes. After a CSS change, bump `?v=` on `css/main.css` in `index.html` so the entry stylesheet is fetched fresh.
