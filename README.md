# jelizarovas.com

Personal portfolio website for Arnas Jelizarovas — live at **[jelizarovas.com](https://jelizarovas.com)**.

This is a static, frontend-only repository deployed to **GitHub Pages**. Reviewed public profile, project, and story content is authored and published in [Ukis Career](https://ukis.app/career), then fetched and bundled at build time so visitors load pre-bundled static assets with zero runtime database reads.

## Layout

- `apps/portfolio/` — React + Vite + Tailwind portfolio frontend, artwork, and Wwwzard character scenes powered by `@posecraft/runtime` (MIT).
- `core/ukis/` — Build-time Ukis snapshot importer and HTML/URL sanitizer (`sync:portfolio`).
- `core/domain/story-catalog.js` — Shared story category and search normalization.
- `core/deploy/` — GitHub Pages static route-shell generator (`build-pages.js`) and live release-marker verifier (`release.js`).
- `.github/workflows/deploy.yml` — Dispatch-only GitHub Actions workflow triggered by Ukis Career's **Deploy website** control.

## Development

```bash
npm ci
npm test
npm run dev
```

## JEL controls

The site uses a small browser build of `@jel/ui 0.3.0-rc.1` for menus, native form controls, tab keys, dock visibility and route direction. The portfolio owns its styles, TanStack Router links, and Posecraft timing. The checked-in module runs with the app's React installation. Local development and Pages builds need no private repository access.

To refresh the module, use a verified UI archive in a JEL checkout with its dependencies installed. Update the version and SHA-256 in `apps/portfolio/scripts/build-jel-ui.mjs` together, check the MIT notice in `apps/portfolio/public/licenses/jel-ui.txt`, and run the following from the repository root.

```bash
node apps/portfolio/scripts/build-jel-ui.mjs /path/to/jel/.artifacts/candidate/jel-ui-0.3.0-rc.1.tgz
npm test
npm run build:pages
```

Keep the private archive outside this repository. Check the section and category menus with keyboard and touch, the dock with reduced motion, and the contact form with simulated delivery before releasing.

## Portfolio content

`apps/portfolio/src/api/portfolio.json` is committed as a minimal placeholder so local dev and tests run without live credentials or personal data. A sync writes the public build input to ignored `portfolio.local.json`. Unpublished items stay in Ukis Career. Publish individual items in Career and use Deploy website to refresh the public site. To override the default source locally, set `UKIS_CAREER_HANDLE` and `UKIS_CAREER_FUNCTIONS_BASE` in `.env.local` (gitignored) and run:

```bash
npm run build
```

## Deployment

Deployments run via `.github/workflows/deploy.yml` (`workflow_dispatch` with `request_id` and `expected_sha`):

1. Verifies the checked-out commit matches `expected_sha`.
2. Runs `npm ci`, `npm run test:ukis`, and `npm run test:pages`.
3. Fetches the reviewed public snapshot from Ukis (`npm run sync:portfolio`).
4. Builds `apps/portfolio/dist` with per-route HTML shells (`*.html`), `404.html`, `deployment.json`, and `deployment/<requestId>.json`.
5. Publishes to GitHub Pages with a per-request marker for live verification.
