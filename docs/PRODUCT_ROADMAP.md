# Product Roadmap — HunarProof AI

Vision: help skilled workers turn practical experience into organised,
reviewable evidence — *Turning Practical Skills into Verifiable Evidence* —
while keeping assessment decisions with qualified humans.

> Independent project. No NAVTTC/NVQF affiliation, partnership, or approval is
> claimed or implied by anything on this roadmap. Qualification titles/levels
> remain provisional until/unless an institution validates them. Items below
> are plans, not commitments, customers, or impact claims.

## Now — implemented (demo)

- Worker / assessor / admin roles with server-side authorisation
- Evidence capture (text incl. Roman Urdu, project records, file uploads)
- Deterministic local extraction + mapping suggestions with strength labels
  (`shows` / `suggests` / `unverified`) and rationale
- Gap analysis and portfolio export
- Assessor cases and structured human reviews
- Admin stats, user management, audit logs, config view
- Demo seed data (labelled demo standards), sample evidence, test suites

## Next — hardening the core

- Richer evidence types and better extraction quality (synonyms, negation,
  more trades) with an evaluation set of synthetic, consented examples
- Assessor tooling: side-by-side evidence/criterion view, bulk confirm/reject,
  request-more-evidence messaging to the worker
- Portfolio polish: printable/PDF export with disclaimer and audit trail
- Accessibility and Urdu-script (not only Roman Urdu) interface options
- Password reset, email verification, rate limiting, account lockout

## Later — optional integrations (only with explicit configuration)

- External AI provider for extraction/mapping, behind the existing provider
  abstraction, with clear data-sharing disclosure to workers
- OCR for scanned certificates/records; speech-to-text for voice evidence
  (both already report `unavailable` transparently when unconfigured)
- Object storage + server database for multi-user deployment; HTTPS,
  backups, monitoring

## Requires institutional validation (not a software decision)

- Adoption of official standards and qualification titles/levels
- Recognition-of-prior-learning or certification workflows, assessor
  accreditation, appeals, and quality assurance
- Identity verification and evidence-authenticity processes
- Any claim of equivalence to a formal qualification

These require partnership with, and approval by, the relevant institution.
Until then HunarProof AI is a portfolio-preparation and review-support tool,
and its output must be presented as such.

## Explicit non-goals

- AI-only certification or automated pass/fail decisions
- Presenting demo standards as official NVQF standards
- Invented customers, testimonials, or impact numbers in project materials
- Collecting sensitive personal data (e.g. CNIC) in the demo
