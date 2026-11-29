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
