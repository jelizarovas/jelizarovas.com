# jelizarovas.com

Personal portfolio and private résumé site for Arnas Jelizarovas — live at **[jelizarovas.com](https://jelizarovas.com)**.

This repository maintains the portfolio frontend, artwork, Firebase Hosting assembly, and existing private résumé links. Ongoing career management and public portfolio content publishing live in [Ukis Career](https://ukis.app/career) (see [static portfolio publishing](docs/UKIS_PORTFOLIO.md)).

| Application | Local command | Production route |
| --- | --- | --- |
| Portfolio | `npm run dev` | `https://jelizarovas.com/` |
| Résumé | `npm run dev:resume` | `https://jelizarovas.com/resume/:resumeId` |

The portfolio and résumé are separate Vite applications assembled into one public Firebase Hosting artifact. The former dashboard Hosting site redirects all paths to `https://ukis.app/career`.

## Workspace map

- `brain/`: retained career facts and evidence for historical local tools. New portfolio builds use Ukis's reviewed snapshot.
- `applications/`: job dossiers, posting snapshots, and tailored artifacts.
- `pipeline/`: generated application read model and follow-up state.
- `core/`: scoring, tailoring, lifecycle, PDF, synchronization, and Firebase migration logic.
- `apps/portfolio/`: public portfolio and hire-me surface.
- `apps/resume/`: public and protected résumé routes.
- `hosting/career-retired/`: fallback page for the retired dashboard redirect.
- `functions/`: admin publication and protected résumé redemption endpoints.

## Development

```bash
npm install
npm run test:ukis
npm run validate
```

The retired dashboard app, local server, and its verification skill were removed. Their source remains recoverable from Git history. Canonical records, local career tools, and shared Firebase services are retained.

## Firebase preparation

Build all Firebase artifacts:

```bash
npm run build:firebase
```

This creates `dist/firebase-public` with the portfolio at `/` and the résumé app at `/resume/**`. The retirement redirect requires no frontend build.

See [docs/FIREBASE_TRANSITION.md](docs/FIREBASE_TRANSITION.md) before configuring Auth, importing data, setting the admin claim, or deploying.

## Safety invariants

- Historical local materials reference `brain/data/*.json`. Public website content comes from a reviewed Ukis snapshot.
- Generating application materials never marks a job Applied.
- Private Career OS data never enters a public Hosting build.
- A URL PIN is exchanged by a server function; it is never compared with a value embedded in browser code.
- Firebase client configuration identifies the project. Firestore/Storage Rules and admin claims provide authorization.
