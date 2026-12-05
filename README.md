# Into the New Age of Heroes Wiki

Fan-made character wiki for **Kamiya Ren (Genesis)**, an original character.
Plain HTML + CSS + JavaScript, no build step and no external dependencies.

## Files
- `index.html` – page shell
- `app.js` – router, rendering, table of contents, tabs, search, lightbox
- `data.json` – all content (English). Edit this file to change the wiki.
- `assets/style.css` – theme and layout
- `assets/img/` – portraits

## Features
Overview / Plot / Relationships / Gallery tabs, collapsible infobox groups,
Anime/Manga portrait switch, spoiler blocks with Expand/Collapse, collapsible
sections, auto-generated table of contents, stats table, search, light/dark theme.

## Editing content
Sections are objects in `data.json` (`id`, `title`, `paras`, `list`, `children`,
`stub`, `spoiler`). Adding or changing text does not require touching `app.js`.
A second portrait version (e.g. Debut) turns on by setting `enabled: true` for it
in `character.versions` and adding its image to `character.portraits`.

## Run locally
    python3 -m http.server 8000
