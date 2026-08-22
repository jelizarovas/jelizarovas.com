# Career Acceleration & Intelligence Operating System

An integrated career engine and portfolio monorepo designed to capture comprehensive professional knowledge, generate tailored ATS resumes and cover letters, run proactive job search pipeline cadences, and master interview performance.

---

## Repository Architecture

`	ext
├── apps/
│   └── resume/          # Interactive React + Vite + Tailwind Resume Web App
├── brain/               # Master Career Brain & Knowledge Vault (Jake Van Clief framework)
│   ├── jobs/            # Granular job dossiers, responsibilities, metrics
│   ├── projects/        # Deep-dive project & product architectural breakdowns
│   ├── stories/         # STAR/CAR achievement story bank
│   ├── skills/          # Master skill matrix & technical proficiencies
│   ├── education/       # Academic credentials & coursework
│   └── profile/         # Master pitch, target roles, comp preferences
├── ats-engine/          # High-Ranking ATS Resume & Application Tailoring Engine
│   ├── jobs-inbox/      # Ingest target job descriptions
│   ├── resumes/         # Generated tailored resumes
│   ├── cover-letters/   # Generated tailored cover letters
│   └── application-answers/ # Custom Q&A for application forms
├── pipeline/            # CRM Job Lead Tracker & Company Intelligence
│   ├── PIPELINE.md      # Kanban / Stage tracking table
│   ├── cadences/        # Multi-touch outreach playbooks
│   ├── leads/           # Target company & stakeholder dossiers
│   └── companies/       # Researched company profiles
└── training/            # Interview Mastery & De-Risking Training Module
    ├── frameworks/      # Interview psychology & answer frameworks
    ├── question-bank/   # Core behavioral, technical, and leadership Q&A
    └── mock-sessions/   # Practice simulation logs and feedback
`

---

## Running the Interactive Resume App

`ash
# Run dev server with network exposure (for phone testing)
npm run dev

# Run local dev server only
npm run dev:local

# Build for production
npm run build
`
