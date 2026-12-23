# HunarProof AI

**Turning Practical Skills into Verifiable Evidence**

HunarProof AI is a web application that helps skilled workers — starting with solar
installation work — turn practical experience into an organised, reviewable evidence
portfolio. A worker records what they have done (text descriptions, project records,
and uploaded files), the system extracts and structures claims from that evidence,
suggests mappings to competency units and performance criteria, highlights gaps, and
produces a portfolio that a human assessor can review.

> **Important disclaimer:** HunarProof AI is an independent software project. It is
> **not affiliated with, endorsed by, partnered with, or approved by NAVTTC, NVQF,
> or any government or awarding body.** References to qualification titles or levels
> (including any NVQF-style title/level) are **provisional and illustrative only**.
> The standards data shipped with the demo is **demonstration data, not official
> NVQF standards**. HunarProof AI does **not** certify anyone: AI output is a
> suggestion, and only a qualified human assessor — operating under a recognised
> institution's own rules — can make an assessment decision.

---

## What it does

1. **Capture evidence** — Workers add evidence items: written experience
   descriptions (including Roman Urdu text), project records, and file uploads.
2. **Extract claims** — A provider-abstracted AI pipeline (with a deterministic
   local fallback that needs no API key) extracts structured claims: tasks,
   tools, materials, safety practices, and outcomes, each with a confidence score.
3. **Suggest mappings** — Extracted claims are *suggested* as mappings to
   competency units and performance criteria. Suggestions are labelled
   `shows` / `suggests` / `unverified` — they are never proof by themselves.
4. **Show gaps** — Gap analysis lists criteria with no or weak supporting
   evidence so the worker knows what to document next.
5. **Build a portfolio** — The worker exports a structured portfolio summary
   of evidence, mappings, and gaps.
6. **Human review** — An assessor opens an assessment case, reviews the
   evidence and suggested mappings, and records a decision. The human decides;
   the AI does not.

## Features

- Role-based accounts: **worker**, **assessor**, **admin**
- Worker profile and dashboard (evidence count, mapping coverage, gaps)
- Evidence CRUD with file upload and download, plus on-demand processing
- Structured extraction with confidence scores and language detection
  (English / Roman Urdu / mixed)
- Competency mapping suggestions with rationale and strength labels
- Gap analysis per qualification
- Portfolio export
- Assessor case queue and structured reviews
- Admin statistics, user management, audit logs, and configuration view
- Audit logging of sensitive actions
- Deterministic local AI fallback — the full demo runs offline with no API key
- Optional OCR / speech-to-text integrations that report *unavailable*
  transparently when not configured (they never fabricate output)

## Architecture

```mermaid
flowchart LR
    subgraph Client
        FE[React + Vite frontend<br/>port 5173]
    end
    subgraph Server
        API[Flask REST API<br/>port 5050]
        AUTH[Auth & role checks]
        PIPE[AI pipeline<br/>provider abstraction]
        LOCAL[Deterministic local<br/>fallback extractor]
        OPT[Optional OCR / STT<br/>integrations]
        AUDIT[Audit logging]
    end
    DB[(SQLite database)]
    FILES[(Upload storage)]

    FE -->|JSON over HTTP| API
    API --> AUTH
    API --> PIPE
    PIPE --> LOCAL
    PIPE -.->|if configured| OPT
    API --> DB
    API --> FILES
    API --> AUDIT
    AUDIT --> DB
```

See [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md) for detail.

## Tech stack

| Layer    | Technology                                             |
|----------|--------------------------------------------------------|
| Frontend | React, Vite, JavaScript/TypeScript, Vitest             |
| Backend  | Python, Flask, SQLAlchemy, pytest                      |
| Database | SQLite (local development and demo)                    |
| AI       | Provider abstraction; deterministic local fallback by default; optional external provider / OCR / STT when configured |
| Tooling  | PowerShell scripts (Windows), shell scripts (Linux/macOS) |

## Quick start

### Windows (PowerShell)

```powershell
cd hunarproof-ai
.\scripts\setup.ps1        # create venv, install deps, seed demo data
.\scripts\start-backend.ps1    # terminal 1 — http://localhost:5050
.\scripts\start-frontend.ps1   # terminal 2 — http://localhost:5173
```

Then open <http://localhost:5173> and sign in with a demo account below.

### Manual (any OS)

Backend:

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\Activate.ps1
# Linux/macOS:  source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed     # create database + demo data (idempotent)
python run.py          # http://localhost:5050
```

Frontend (second terminal):

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Full step-by-step instructions, including Windows 10 + VS Code, are in
[docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md). A guided walkthrough for reviewers
is in [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md).

## Demo accounts

Seeded by `python -m app.seed` for local demonstration only:

| Role     | Email                        | Password      |
|----------|------------------------------|---------------|
| Worker   | `worker@demo.hunarproof.ai`   | `DemoPass123!` |
| Assessor | `assessor@demo.hunarproof.ai` | `DemoPass123!` |
| Admin    | `admin@demo.hunarproof.ai`    | `DemoPass123!` |

These are public demo credentials. Never use them in a real deployment, and
never enter real personal data into a demo instance.

## Ports

| Service  | Port | URL                     |
|----------|------|-------------------------|
| Backend  | 5050 | http://localhost:5050   |
| Frontend | 5173 | http://localhost:5173   |

## Environment variables

Copy `.env.example` to `.env` (backend) and adjust. Key variables:

| Variable | Used by | Default / example | Purpose |
|----------|---------|-------------------|---------|
| `FLASK_ENV` | Backend | `development` | Runtime environment |
| `SECRET_KEY` | Backend | placeholder | Session/token signing — change in production |
| `DATABASE_URL` | Backend | `sqlite:///hunarproof.db` | Database connection |
| `PORT` | Backend | `5050` | Backend port |
| `CORS_ORIGINS` | Backend | `http://localhost:5173` | Allowed frontend origins |
| `UPLOAD_FOLDER` | Backend | `uploads` | Evidence file storage |
| `MAX_CONTENT_LENGTH` | Backend | `10485760` (10 MB) | Max upload size in bytes |
| `AI_PROVIDER` | Backend | `deterministic` | `deterministic` = local deterministic fallback; other values enable an external provider |
| `AI_API_KEY` | Backend | *(empty)* | External AI provider key, if used |
| `OCR_PROVIDER` / `STT_PROVIDER` | Backend | *(empty)* | Optional OCR / speech-to-text; empty = unavailable |
| `VITE_API_BASE_URL` | Frontend | `http://localhost:5050` | Backend base URL seen by the browser |

See `.env.example` for the complete list. Never commit a real `.env`.

## Testing

```bash
# Backend (from backend/, venv active)
pytest

# Frontend (from frontend/)
npm test
npm run build
```

On Windows, `.\scripts\run-tests.ps1` runs the backend and frontend suites.
See [docs/TESTING.md](docs/TESTING.md) and [tests/README.md](tests/README.md).

## Project structure

```
hunarproof-ai/
├── backend/            # Flask API (app/, run.py, requirements.txt, tests/)
├── frontend/           # React + Vite app (src/, package.json)
├── docs/               # Architecture, schema, API, AI pipeline, setup, demo guide
├── scripts/            # PowerShell (.ps1) and shell (.sh) helpers
├── sample_data/        # Synthetic sample evidence for trying the demo
├── tests/              # Test layout overview (suites live with backend/frontend)
├── .env.example        # Placeholder environment configuration
├── .gitignore
├── LICENSE
└── README.md
```

## Status: what is real, what is demo, what is optional

### Implemented
- Accounts with worker / assessor / admin roles and role-protected API routes
- Worker profiles, evidence CRUD, file upload/download, evidence processing
- Structured extraction and mapping suggestions via the local deterministic
  pipeline (no API key required), with confidence scores and strength labels
- Gap analysis, portfolio export, assessor cases and reviews
- Admin stats, user listing, audit logs, configuration view
- Demo seed data and demo accounts; backend and frontend test suites

### Demo-only
- All seeded users, trades, qualifications, competency units, performance
  criteria, and standards sources are **demonstration data**. They are modelled
  in the *style* of competency-based standards but are **not official NVQF
  standards**, and any qualification title/level shown is provisional.
- Sample evidence in `sample_data/` is synthetic, invented for demonstration.

### Optional integrations
- External AI provider (extraction/mapping) — off by default; the local
  fallback is the reference behaviour.
- OCR for scanned documents and speech-to-text for audio evidence — when not
  configured, the API reports them as unavailable rather than guessing.

### Known limitations
- SQLite and local file storage target local/demo use, not production scale.
- The local extractor is rule/keyword-based: it can miss nuance, sarcasm,
  negation, and domain synonyms, and its confidence scores are heuristics,
  not probabilities of truth. **Confidence is not proof.**
- Mapping suggestions require human verification; weak or wrong suggestions
  are possible, especially for short or ambiguous evidence.
- No identity verification, proctoring, or plagiarism/authenticity checking:
  the system organises claims; it cannot verify that work was actually done
  by the claimant.
- Demo credentials are public; there is no production hardening claim.

### Requires institutional validation
- Any use for real recognition of prior learning, certification, licensing,
  or employment decisions would require validation, approved standards, and
  governance by the relevant institution. HunarProof AI makes no such claim.

## Documentation

- [Project architecture](docs/PROJECT_ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [AI pipeline](docs/AI_PIPELINE.md)
- [Security and privacy](docs/SECURITY_AND_PRIVACY.md)
- [Local setup](docs/LOCAL_SETUP.md)
- [Testing](docs/TESTING.md)
- [Product roadmap](docs/PRODUCT_ROADMAP.md)
- [Demo guide](docs/DEMO_GUIDE.md)

## License

MIT — see [LICENSE](LICENSE). Copyright © HunarProof AI Contributors.
