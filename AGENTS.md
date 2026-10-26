# Career OS Agent Router

Welcome to the Career OS workspace. This file routes tasks to the correct subsystem.

## Workspace layout

| Path | Form | Purpose |
| :--- | :--- | :--- |
| `brain/` | Knowledge bundle | Canonical source of truth for career facts, achievements, and stories |
| `applications/` | Record library | Uniform opportunity records, posting snapshots, and tailored drafts |
| `pipeline/` | Pipeline read model | Application lifecycle tracking, follow-up cadence, and PIPELINE.md export |
| `training/` | Knowledge vault | Interview question bank, answering frameworks, and mock session notes |
| `core/` | Factory | Domain logic, opportunity scoring, ATS tailoring, and validation suite |
| `apps/portfolio/` | Consumer app | Public portfolio and hire-me surface for `jelizarovas.com` |
| `apps/resume/` | Consumer app | Web presentation résumé application |
| `hosting/career-retired/` | Redirect | Old career dashboard redirects to `https://ukis.app/career` |
| `.agents/skills/` | Reference | Installed project-level skills and verification procedures |

## Routing table

- **Edit current portfolio content:** Use Ukis Career's reviewed public snapshot. Read `docs/UKIS_PORTFOLIO.md`. Fetch at build time; do not add browser content reads.
- **Maintain historical local career materials:** Open `brain/CONTEXT.md`. Retain `brain/data/*.json` as evidence for existing local records.
- **Import a job or review tailored materials:** Open `applications/CONTEXT.md` and read `applications/<job-id>/`.
- **Update application stage or schedule follow-up:** Open `pipeline/CONTEXT.md` and run `core/pipeline/`.
- **Prepare for an interview or review question frameworks:** Open `training/CONTEXT.md`.
- **Run system validation or build applications:** Read `core/validation/validate.js` or run `npm run validate`.
- **Career dashboard:** Retired. Use `https://ukis.app/career`. Keep shared portfolio and private résumé services in this repository.
- **Start the public portfolio:** Run `npm run dev`.
- **Start the public résumé application:** Run `npm run dev:resume`.

## Invariants

1. Ukis owns current Career records and reviewed public website content. `brain/data/*.json` remains the evidence source for historical local materials.
2. Every résumé claim must reference a verified achievement ID in `brain/data/achievements.json`.
3. Generating materials does not move a job to Applied. Only explicit confirmation moves it to Applied.
4. SQLite is a generated read cache. Deterministically rebuild it with `node core/pipeline/rebuild-index.js`.
5. All local servers must bind strictly to `127.0.0.1`.
