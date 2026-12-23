# Testing — HunarProof AI

## Commands

Backend (from `backend/`, virtualenv active):

```bash
pytest                 # full backend suite
pytest -q              # quiet summary
pytest tests/test_evidence.py -k process   # single file / test filter
```

Frontend (from `frontend/`):

```bash
npm test               # Vitest suite
npm run build          # production build must succeed
```

Windows, both suites from the repo root:

```powershell
.\scripts\run-tests.ps1
```

## Layout

- `backend/tests/` — pytest: unit tests (extraction, mapping, gap logic),
  API tests (auth, roles, evidence CRUD/process/download, standards,
  mappings, portfolio, assessor, admin), and an end-to-end workflow test
  (register/login → add evidence → process → mappings → gaps → portfolio →
  assessor review). See [../tests/README.md](../tests/README.md).
- `frontend/` — Vitest component/unit tests alongside the source they cover.

## What must be covered

- **Auth & roles:** login success/failure, unauthenticated 401, wrong-role 403,
  ownership isolation (worker A cannot read worker B's evidence), public
  registration cannot create an admin.
- **Evidence lifecycle:** create (text + upload), edit resets processed state,
  delete removes file/extractions/mappings, download respects ownership,
  oversize upload → 413.
- **AI pipeline (local provider):** deterministic output for fixed input,
  language detection (English / Roman Urdu / mixed), claim extraction,
  mapping strength labels, OCR/STT `unavailable` transparency (no fabricated
  text), re-processing idempotence.
- **Gap analysis & portfolio:** covered vs gap vs weak criteria; export
  snapshot contains mappings with labels and the demo disclaimer.
- **Assessor workflow:** case creation, review outcomes, decision only via
  human review (pipeline never sets it).
- **Admin:** stats shape, user activation/role change, audit log entries for
  sensitive actions, config endpoint never leaks secrets.
- **Seed:** `python -m app.seed` is idempotent and creates the three demo
  accounts and demo-labelled standards.

## Conventions

- Tests use an isolated temporary database and upload folder; they must never
  touch the developer's demo database or real files.
- No test may depend on network access or an external AI/OCR/STT provider;
  the deterministic local provider is the test reference. Optional-provider
  code paths are tested with fakes/mocks for the `unavailable` and `failed`
  branches.
- Test data is synthetic. Demo standards in tests are labelled demo, exactly
  as in the seed.
- A green suite is evidence, not proof: it does not validate extraction
  quality on real-world evidence or any institutional assessment use.

## Manual smoke test (after setup)

1. `GET http://localhost:5050/api/health` → `{"status":"ok"}`.
2. Log in at `http://localhost:5173` as each demo role.
3. As worker: add sample evidence from `sample_data/`, process it, check
   mappings + gaps, export a portfolio.
4. As assessor: open the case, record a review.
5. As admin: check stats and audit logs show the actions above.

See [DEMO_GUIDE.md](DEMO_GUIDE.md) for the full reviewer script.
