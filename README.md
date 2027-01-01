# PumpkinLoaderDev

The developer website for PumpkinLoader: guides, examples and the API reference for making Pumpkin Days mods.

Plain HTML, CSS and JavaScript, with no build step. Open `index.html` straight from the folder, or host the folder as-is (GitHub Pages works).

| Path | What it is |
|---|---|
| `index.html` | Home page, with the Download PumpkinLoader button |
| `about.html` | About me, with a card per project |
| `projects/` | One page per project: what it does, install, settings, and a Download button for its newest release |
| `docs/` | Guides: getting started, mod.json, content, game data, Lua, C++, tools, settings, publishing, examples |
| `api/` | API reference pages (the cards are built from `assets/js/api-data.js`) |
| `assets/js/site.js` | Shared header, sidebar, search, "on this page", code highlighting and copy buttons |
| `assets/js/api-data.js` | Every API entry (C API, PLHelpers, Lua) and the extra search topics |
| `assets/css/site.css` | The look: wood, cream panels, green borders, Lilita One |
| `assets/fonts/` | Lilita One (SIL Open Font License, see `OFL.txt`) |

To add a guide page, copy a page from `docs/` and add it to `NAV` at the top of `site.js`. To document a new API function, add an entry to `api-data.js`.

Download buttons need no version number: `<a data-release="owner/repo" data-asset="exe|zip">` asks GitHub for the newest release when the page loads and links its file; a `<small data-release-note>` next to it shows the version and size.

Online at https://surgamingoninsulin.github.io/PumpkinLoaderDev/ (GitHub Pages). The loader's **Dev Docs** button opens it (`kDevDocsUrl` in `PumpkinLoader/installer/installer.cpp`).
