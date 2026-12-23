# Project Architecture — HunarProof AI

> Independent project. Not affiliated with, endorsed by, or approved by NAVTTC,
> NVQF, or any awarding body. Demo standards are demonstration data, not official
> standards. AI suggests; a human assessor decides. The system never certifies.

## Overview

HunarProof AI is a two-tier web application:

- **Frontend** — React + Vite single-page app on port **5173**. Role-aware UI for
  workers, assessors, and admins. Talks to the backend over JSON HTTP.
- **Backend** — Python + Flask REST API on port **5050**. Owns authentication,
  authorisation, evidence storage, the AI pipeline, mapping/gap logic,
  portfolio export, assessor workflow, admin functions, and audit logging.
- **Database** — SQLite for local/demo use (15 tables, see
  [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)). The data layer is ORM-based so a
  server database can replace SQLite without redesigning the schema.
- **File storage** — Local `uploads/` directory for evidence files in demo use.

```mermaid
flowchart TB
    subgraph Browser
        W[Worker UI]
        A[Assessor UI]
        AD[Admin UI]
    end
    subgraph Backend["Flask API :5050"]
        AUTH[Auth + role guard]
        EV[Evidence service]
        PIPE[AI pipeline<br/>provider abstraction]
        MAP[Mapping + gap analysis]
        PORT[Portfolio export]
        CASE[Assessment cases + reviews]
        ADMIN[Admin stats/users/audit/config]
        LOG[Audit logger]
    end
    DB[(SQLite)]
    FS[(uploads/)]
    EXT{{Optional external AI / OCR / STT}}

    W & A & AD -->|JSON, Bearer token| AUTH
    AUTH --> EV & MAP & PORT & CASE & ADMIN
    EV --> PIPE
    PIPE --> MAP
    PIPE -.->|only if configured| EXT
    EV --> FS
    EV & MAP & PORT & CASE & ADMIN --> DB
    AUTH & EV & CASE & ADMIN --> LOG
    LOG --> DB
```

## Request lifecycle (evidence → review)

1. Worker creates an evidence item (text and/or file upload). Status: `draft`/`submitted`.
2. Worker (or system) triggers `POST /api/evidence/{id}/process`.
3. The AI pipeline extracts structured claims (see [AI_PIPELINE.md](AI_PIPELINE.md))
   and stores them in `evidence_extractions`.
4. Mapping logic compares extracted claims against `performance_criteria` and
   writes *suggested* rows to `competency_evidence_mappings` with a strength
   label (`shows` / `suggests` / `unverified`), confidence, and rationale.
5. Gap analysis aggregates mappings per qualification: criteria with no or weak
   evidence are reported as gaps.
6. Worker exports a portfolio (`portfolio_exports`) summarising evidence,
   mappings, and gaps.
7. An assessor opens an `assessment_cases` record, reviews evidence and
   mappings, and records `assessor_reviews` decisions. Only this human step
   carries assessment weight.
8. Sensitive actions (login, evidence changes, reviews, admin actions) are
   written to `audit_logs`.

## Backend layout (contract)

```
backend/
├── run.py                  # entry point: python run.py  (port 5050)
├── requirements.txt
├── app/
│   ├── __init__.py         # app factory
│   ├── models.py           # SQLAlchemy models (15 tables)
│   ├── seed.py             # python -m app.seed  (demo data, idempotent)
│   ├── routes/             # auth, worker, evidence, standards, mappings,
│   │                       # gap analysis, portfolio, assessor, admin
│   ├── services/           # AI pipeline, mapping, gap analysis, export
│   └── utils/              # auth helpers, audit logging, responses
└── tests/                  # pytest suite (unit + API + e2e workflow)
```

## Frontend layout (contract)

```
frontend/
├── package.json            # npm run dev (5173), npm test, npm run build
├── index.html
└── src/
    ├── main.jsx / App.jsx
    ├── api/                # API client (VITE_API_BASE_URL)
    ├── pages/              # login, worker dashboard, evidence, gaps,
    │                       # portfolio, assessor cases, admin
    └── components/
```

## Design decisions

- **Provider abstraction for AI.** Extraction/mapping sit behind one interface.
  The default provider is a deterministic local implementation (keyword/rule
  based) so the demo is reproducible offline with no API key and no cost.
  An external provider can be configured via environment variables; the API
  contract and stored schema do not change.
- **Confidence ≠ proof.** Every extraction/mapping carries a heuristic
  confidence and a strength label. UI and API present these as suggestions
  requiring human verification — never as verified competence.
- **Transparent unavailability.** OCR/STT are optional. When unconfigured,
  processing reports them as unavailable; the system never invents text for
  an image or audio file it could not read.
- **Role separation.** Workers see only their own data; assessors see cases
  assigned/available to them; admins see system-level data. Enforced server-side.
- **Auditability.** `audit_logs` records who did what, when, to which entity.
- **Demo data isolation.** Seeded standards are labelled demo in the data
  (`standards_sources.is_demo`) and in the UI/docs. They must never be
  presented as official NVQF standards.

## Implemented / demo / optional / limitations

| Category | Items |
|---|---|
| Implemented | Auth + roles, profiles, evidence CRUD + upload/download, local extraction, mapping suggestions, gap analysis, portfolio export, assessor cases/reviews, admin stats/users/audit/config, audit logging |
| Demo-only | Seeded users/accounts, trades, qualifications (provisional titles/levels), competency units, criteria, sample evidence |
| Optional integration | External AI provider, OCR, speech-to-text |
| Known limitations | SQLite + local files (not production scale); heuristic extraction; no identity/authenticity verification; public demo credentials |
| Requires institutional validation | Any real RPL/certification/licensing use; official standards; assessor governance |
