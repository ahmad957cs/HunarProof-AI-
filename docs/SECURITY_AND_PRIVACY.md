# Security and Privacy — HunarProof AI

Scope: the local/demo application in this repository. This document describes
what the code does and does not protect; it is not a production security
certification. Independent project — no NAVTTC/NVQF affiliation.

## Authentication and authorisation

- Passwords are stored only as salted hashes, never plaintext, and are never
  returned by the API.
- Login returns a bearer token; authenticated routes require
  `Authorization: Bearer <token>`.
- Role checks (`worker` / `assessor` / `admin`) are enforced server-side on
  every route, as are ownership checks (a worker can only read/modify their
  own evidence, mappings, and portfolios; assessors access worker data through
  assessment cases; admins have system-level access).
- Public registration cannot create an `admin` account.
- **Demo accounts are public** (`worker@` / `assessor@` / `admin@demo.hunarproof.ai`,
  password `DemoPass123!`). They exist for local demonstration only. Any real
  deployment must remove/reseed them and set a strong `SECRET_KEY`.

## Secrets and configuration

- Secrets come from environment variables (`.env`, git-ignored). `.env.example`
  contains placeholders only.
- `GET /api/admin/config` returns non-secret configuration only — never keys
  or password hashes.
- Never commit `.env`, database files, or uploads; `.gitignore` covers them.

## Uploads

- Upload size is capped (`MAX_CONTENT_LENGTH`, default 10 MB → HTTP 413).
- Files are stored under server-generated names in `UPLOAD_FOLDER`; the
  original filename is kept as metadata only, preventing path traversal via
  crafted filenames.
- Downloads go through the API with the same ownership/role checks as viewing
  the evidence item — files are not served from a public static directory.
- File-type validation should be treated as defence-in-depth, not a guarantee:
  do not open untrusted uploads outside a safe viewer. Antivirus scanning is
  **not** implemented.

## Data protection and privacy

- Data collected: account details, worker/assessor profile fields, evidence
  (text/files), extractions, mappings, reviews, exports, audit logs.
- By default everything stays local: SQLite database + local uploads, and the
  local AI provider processes text on the same machine. **No evidence leaves
  the machine unless an external AI/OCR/STT provider is explicitly configured**,
  in which case that provider's privacy terms apply and users must be told.
- Audit logs record actor, action, entity, timestamp, and IP for sensitive
  actions. They must not contain passwords, tokens, or evidence contents.
- Workers can delete their own evidence items (file, extractions, and mappings
  are removed). Full account erasure/export workflows for regulatory compliance
  (e.g. GDPR-style rights) are **not** implemented — required before real use.
- Do not enter real personal data (CNIC numbers, phone numbers, addresses,
  photos of identifiable people) into a demo instance.

## Transport and deployment notes

- Local development runs over plain HTTP on `localhost` (backend 5050,
  frontend 5173). That is acceptable only for local demo use.
- A real deployment would require, at minimum: HTTPS, a strong unique
  `SECRET_KEY`, removal of demo accounts, a server database, restricted CORS
  (`CORS_ORIGINS` set to the real frontend origin), backups, and rate limiting
  on auth endpoints. Rate limiting and account lockout are **not** implemented
  in the demo.
- CORS is configured from `CORS_ORIGINS` (default `http://localhost:5173`);
  do not use a wildcard origin with credentials in production.

## AI-specific safeguards

- AI output is labelled as suggestion (`shows` / `suggests` / `unverified`)
  with heuristic confidence; the UI/API must never present it as verified
  competence or certification. Only a human assessor review records a decision.
- OCR/STT unavailability is reported transparently; the system never
  fabricates extracted text.
- Evidence text is treated as data, not instructions: extraction is
  rule-based locally, and any external provider integration must not let
  evidence content trigger actions (no tool execution from evidence text).

## Known limitations / not implemented

- No MFA, email verification, password-reset flow, or session revocation list.
- No antivirus scanning, content moderation, or authenticity/plagiarism checks.
- No identity verification — the system cannot prove who did the described work.
- SQLite + local files: no encryption at rest beyond OS/disk controls.
- No formal penetration test or compliance claim of any kind.

## Reporting issues

For this demo project, report security concerns to the repository maintainers
privately rather than opening a public issue with exploit details or real data.
