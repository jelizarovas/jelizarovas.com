# jelizarovas.com Agent Guide

Public, frontend-only repository for `https://jelizarovas.com`, hosted on GitHub Pages.

## Layout

- `apps/portfolio/` — Public portfolio Vite + React app and Posecraft character assets.
- `core/ukis/` — Build-time Ukis public snapshot importer and sanitizer.
- `core/domain/story-catalog.js` — Shared story search/category helpers.
- `core/deploy/` — GitHub Pages route-shell builder (`build-pages.js`) and live marker verifier (`release.js`).
- `.github/workflows/deploy.yml` — Dispatch-only GitHub Pages deployment workflow.

## Invariants

1. **Public repository:** Never commit private career records, personal home addresses, phone numbers, résumé PDFs, `.env*` files, or secrets.
2. **Ukis owns content:** Reviewed public portfolio content is authored in Ukis Career (`ukis.app`) and fetched only at build time via `npm run sync:portfolio`. Do not add runtime database reads for portfolio content.
3. **Local servers bind to `127.0.0.1`:** Use `npm run dev` / `npm run preview`.
4. **Tests:** Run `npm test` (`npm run test:ukis && npm run test:pages`) before committing.
5. **Images:** Follow the image rules below for every generated or added image. `core/deploy/images.test.js` enforces them.

## Images (`apps/portfolio/public/images/`)

Generators usually output large PNGs (1024px or more, often over 1 MB). Never commit that output as-is. Resize and convert it first.

| Use | Max size (px) | Format | Target file size |
|---|---|---|---|
| Story cover (`images/stories/`) | 480×480 | WebP, quality ~80 | ≤ 60 KB |
| Project cover (`images/projects/`) | 540×720 | WebP, quality ~78 | ≤ 60 KB |
| Dock / menu icons (`images/dock/`) | 128×128 | WebP, quality ~88 | ≤ 10 KB |
| Project icons / favicons (`images/projects/icons/`) | 128×128 | WebP (or SVG), quality ~88 | ≤ 10 KB |

- **WebP only.** Keep the alpha channel when the source has transparency. Do not add PNG or JPEG files; SVG is fine for vector art.
- **Size for display.** Size each image for about 2–3× its largest displayed CSS size, not the generator's output size. Covers display at about 160–250 CSS px.
- **Example conversion** (Pillow is installed): `python -c "from PIL import Image; im=Image.open('in.png'); im.thumbnail((480,480), Image.LANCZOS); im.save('out.webp','WEBP',quality=80,method=6)"`
- **Version filenames** (`-v1`, `-v2`) and delete superseded versions in the same commit. Only files referenced from `src/`, `core/` or the Ukis snapshot should ship.
- **Wwwzard placeholders are not images.** Each character box first shows its scene's first-frame poster: an inline SVG in `apps/portfolio/src/characters/posters/` exported by Posecraft. After editing any `*.scene.json`, run `npm --prefix apps/portfolio run posters` (it needs the Posecraft repo at `../posecraft` or `POSECRAFT_DIR`). `core/deploy/character-posters.test.js` fails if a poster is stale. Do not add character still images.
- **Project icons come from Ukis too.** Set a project's `iconImage` in Ukis Career to a site-hosted `/images/projects/icons/<slug>-v1.webp`. The importer drops external URLs, so download a favicon and convert it first.
- **Cover paths come from Ukis.** A story or project `coverImage` path is set in Ukis Career. When adding or renaming a cover, update its Ukis record to the new `/images/...webp` path, then run `npm run sync:portfolio`.
