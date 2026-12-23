# Demo Guide — HunarProof AI (for reviewers)

A 10–15 minute scripted walkthrough. Everything shown uses synthetic demo
data. Demo standards are **not official NVQF standards**, qualification
titles/levels are provisional, and there is **no NAVTTC/NVQF affiliation**.
The AI suggests; the human assessor decides. Nothing here certifies anyone.

## Before you start

Follow [LOCAL_SETUP.md](LOCAL_SETUP.md): backend on
<http://localhost:5050> (`python run.py`), frontend on
<http://localhost:5173> (`npm run dev`), demo data seeded
(`python -m app.seed`).

Demo accounts (password for all: `DemoPass123!`):

| Role | Email |
|---|---|
| Worker | `worker@demo.hunarproof.ai` |
| Assessor | `assessor@demo.hunarproof.ai` |
| Admin | `admin@demo.hunarproof.ai` |

## Script

### 1. Worker login and dashboard (2 min)
Log in as the worker. Point out the dashboard: evidence count, mapping
coverage, and gap count. Note the demo-data labelling in the UI.

### 2. Add evidence (3 min)
Create a new text evidence item using
`sample_data/solar_experience_en.txt` (synthetic). Optionally repeat with
`sample_data/solar_experience_roman_urdu.txt` to show Roman Urdu handling,
and `sample_data/project_record_sample.txt` as a project record.
Mention file upload; if you upload an image, processing will honestly report
OCR as *unavailable* in the default demo rather than inventing text.

### 3. Process and inspect extraction (2 min)
Process the evidence. Show the structured claims (tasks, tools, safety
practices), detected language, and confidence scores — and say explicitly:
**confidence is a heuristic, not proof** that the work happened.

### 4. Mapping suggestions (2 min)
Show suggested mappings to competency units / performance criteria with
strength labels (`shows` / `suggests` / `unverified`) and the rationale for
each. Stress: these are suggestions for a human to verify, matched against
**demo** criteria (`DEMO-` codes), not official standards.

### 5. Gap analysis (1 min)
Open gap analysis for the demo qualification. Show criteria with no or weak
evidence — this tells the worker what to document next.

### 6. Portfolio export (1 min)
Export the portfolio. Show the snapshot of evidence, labelled mappings, and
gaps, including the demo disclaimer carried in the export.

### 7. Assessor review (3 min)
Log out, log in as the assessor. Open (or create) the assessment case for
the demo worker. Review evidence and mappings, then record a review —
e.g. `more_evidence_needed` with a comment about a missing test record.
Emphasise: **only this human step carries assessment weight**; the AI made
no decision and issued no certificate.

### 8. Admin view (1 min)
Log in as admin. Show stats, user list, audit logs (the actions you just
took should appear), and the config view (AI provider `deterministic`, OCR/STT not
configured, no secrets shown).

## Honest limitations to state out loud

- Demo standards and accounts; no institutional validation or affiliation.
- Local extractor is rule/keyword-based and can miss or over-match;
  confidence is uncalibrated.
- No identity or authenticity verification: the system organises claims, it
  cannot prove who did the work.
- OCR/STT are optional integrations, off in the default demo, and report
  `unavailable` transparently.
- SQLite + local files + public demo credentials: a local demo, not a
  production deployment.

## Resetting the demo

Stop the backend, delete the local demo database file, then re-run
`python -m app.seed` from `backend/` (or `.\scripts\seed-demo.ps1`).
Never do this against data you need to keep.
