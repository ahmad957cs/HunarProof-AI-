# HunarProof AI — Backend

Flask MVP for RPL (Recognition of Prior Learning) evidence intelligence, Solar PV pilot, Pakistan.
Standards data is clearly-labelled **demo** data (`verification_status="demo"`, codes `DEMO-SOLAR-*`).
No NAVTTC/NVQF affiliation is claimed. AI mapping is advisory only: it never approves or certifies,
and confidence is not proof. A generated portfolio is **not a qualification certificate**.

## Run
```bash
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/alembic upgrade head     # create schema (SQLite, instance/hunarproof.db)
.venv/bin/python -m app.seed       # idempotent demo data
.venv/bin/python run.py            # http://127.0.0.1:5050
```
Tests: `.venv/bin/python -m pytest -q`

## Environment variables (see .env.example)
| Var | Default | Purpose |
|---|---|---|
| `SECRET_KEY` / `JWT_SECRET` | dev-only placeholder | JWT signing — **must change in production** |
| `DATABASE_URL` | `sqlite:///instance/hunarproof.db` | SQLAlchemy URL |
| `AI_PROVIDER` | `deterministic` | `external` = stub that transparently falls back if `AI_API_KEY` missing |
| `AI_API_KEY` | — | only for a future external provider |
| `PORT` | `5050` | server port |
| `UPLOAD_FOLDER` / `PORTFOLIO_FOLDER` | `instance/uploads`, `instance/portfolios` | stored outside static, random names |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | allowed frontend origins |

## Demo accounts (demo only)
`worker@demo.hunarproof.ai`, `assessor@demo.hunarproof.ai`, `admin@demo.hunarproof.ai` — password `DemoPass123!`

## API (base /api, Bearer JWT except health/landing-stats/standards GET/register/login)
- `GET /health`, `GET /landing-stats`
- `POST /auth/register|login`, `GET /auth/me`
- `GET|PUT /worker/profile`, `GET /worker/dashboard`
- `POST|GET /evidence`, `GET|DELETE /evidence/<id>`, `GET /evidence/<id>/download`, `POST /evidence/<id>/process`
  (pdf/docx/jpg/jpeg/png/mp3/wav/m4a, max 25MB)
- `GET /standards`, `GET /standards/<id>`, `POST /standards` (admin)
- `GET /mappings?worker_id=`, `GET /gap-analysis[?worker_id=]`
- `POST /portfolio/generate`, `GET /portfolio`, `GET /portfolio/<id>/download`
- `GET /assessor/cases`, `GET /assessor/cases/<id>`, `POST /assessor/cases/<id>/reviews`
  (actions: comment, request_evidence, quality_rating, override, decision, mark_review; decision is assessor-only and attributed)
- `GET /admin/stats|users|audit-logs|config`, `PUT /admin/users/<id>/role`

Errors: 401 unauthenticated, 403 wrong role, 422 validation (with `message`).

## AI pipeline & limitations
Deterministic local provider (`app/ai/`): pypdf/python-docx text extraction, Urdu/Pashto/English
language detection by script, solar keyword extraction (activities/tools/tasks), keyword-overlap
mapping to demo criteria with confidence capped at 0.85 and explicit limitations on every mapping.
- **OCR**: uses pytesseract + tesseract binary only if installed; otherwise status is transparently
  `ocr_unavailable`, image output is split into shows / suggests / unverified, and nothing is fabricated.
- **Speech-to-text**: uses whisper only if installed; otherwise `transcription_unavailable`, and any
  text used is the worker-provided description, clearly labelled.
- External AI provider is a stub: with no key (or no client integration) it falls back to the
  deterministic provider and says so in the extraction `structured.provider_note`.
