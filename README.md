# Career OS

Career OS is a private career intelligence workspace with three web applications and one canonical career knowledge source.

| Application | Local command | Production route |
| --- | --- | --- |
| Portfolio | `npm run dev` | `https://jelizarovas.com/` |
| Résumé | `npm run dev:resume` | `https://jelizarovas.com/resume/:resumeId` |
| Career dashboard | `npm run dashboard` | `https://career.jelizarovas.com/` |

The portfolio and résumé are separate Vite applications assembled into one public Firebase Hosting artifact. The Career dashboard is deployed to the separate `jelizarovascom-career` Hosting site.

## Workspace map

- `brain/`: canonical career facts, evidence, projects, and stories.
- `applications/`: job dossiers, posting snapshots, and tailored artifacts.
- `pipeline/`: generated application read model and follow-up state.
- `core/`: scoring, tailoring, lifecycle, PDF, synchronization, and Firebase migration logic.
- `apps/portfolio/`: public portfolio and hire-me surface.
- `apps/resume/`: public and protected résumé routes.
- `apps/career-dashboard/`: private local/Firebase Career OS interface.
- `functions/`: admin publication and protected résumé redemption endpoints.

## Development

```bash
npm install
npm run sync:career
npm run validate
```

Run `npm run dashboard` for the local filesystem/SQLite workflow. It binds both services to `127.0.0.1`.

## Firebase preparation

Build all Firebase artifacts:

```bash
npm run build:firebase
```

This creates `dist/firebase-public` with the portfolio at `/` and the résumé app at `/resume/**`. The Career dashboard build uses Firebase Auth and Firestore.

See [docs/FIREBASE_TRANSITION.md](docs/FIREBASE_TRANSITION.md) before configuring Auth, importing data, setting the admin claim, or deploying.

## Safety invariants

- `brain/data/*.json` is the source of truth for career claims.
- Generating application materials never marks a job Applied.
- Private Career OS data never enters a public Hosting build.
- A URL PIN is exchanged by a server function; it is never compared with a value embedded in browser code.
- Firebase client configuration identifies the project. Firestore/Storage Rules and admin claims provide authorization.
