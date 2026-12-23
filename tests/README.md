# Tests — HunarProof AI

Test suites live with the code they cover; this folder documents the layout.
See also [`../docs/TESTING.md`](../docs/TESTING.md).

## Layout

```
backend/tests/     # pytest suite
frontend/          # Vitest tests alongside frontend source
tests/README.md    # this overview (no runnable suite here)
```

## Backend — pytest

Run from `backend/` with the virtualenv active:

```bash
pytest
```

Coverage areas:

- **Unit:** local extraction (claims, language detection for English / Roman
  Urdu / mixed), mapping strength labels (`shows` / `suggests` /
  `unverified`), gap-analysis logic, seed idempotence.
- **API:** auth (register/login/me, wrong-role 403, unauthenticated 401),
  worker profile/dashboard, evidence CRUD + process + download (ownership
  isolation, oversize upload 413), standards listing (demo-labelled),
  mappings, gap analysis, portfolio export, assessor cases/reviews,
  admin stats/users/audit/config (config never leaks secrets).
- **End-to-end workflow:** login as worker → add evidence → process →
  mappings created → gap analysis → portfolio export → assessor opens case
  and records a review → audit log contains the actions. This is the
  reviewer journey from `../docs/DEMO_GUIDE.md`, automated.

Tests use an isolated temporary database and upload folder, synthetic data
only, and the deterministic local AI provider — no network, no API keys.
OCR/STT paths are tested for the transparent `unavailable` behaviour.

## Frontend — Vitest

Run from `frontend/`:

```bash
npm test           # Vitest suite
npm run build      # production build must succeed
```

Coverage areas: API client behaviour, auth state/role-based routing,
evidence form and mapping/gap display components (including strength-label
and demo-disclaimer rendering).

## Both suites (Windows)

```powershell
.\scripts\run-tests.ps1
```

Runs backend `pytest`, then frontend `npm test` and `npm run build`,
stopping on the first failure.

## Principles

- A green suite is evidence, not proof: it does not validate extraction
  quality on real-world evidence or any institutional assessment use.
- No test may claim NAVTTC/NVQF affiliation or treat demo standards as
  official; fixtures label demo data as demo.
