# API Documentation — HunarProof AI

Base URL (local): `http://localhost:5050` · All bodies JSON unless noted.
Authenticated routes require `Authorization: Bearer <token>` from login.
Roles: `worker`, `assessor`, `admin`. Errors: `{ "error": "message" }` with
400 (validation), 401 (unauthenticated), 403 (wrong role / not owner),
404 (not found), 413 (upload too large), 500 (server error).

> Demo standards returned by this API are demonstration data, not official
> NVQF standards. Mapping responses are suggestions, not proof or certification.

## Auth

### POST /api/auth/register — public
Request:
```json
{ "email": "new@example.com", "password": "Str0ngPass!", "full_name": "Test Worker", "role": "worker" }
```
Response `201`:
```json
{ "id": 4, "email": "new@example.com", "full_name": "Test Worker", "role": "worker" }
```
Registering as `admin` is not permitted via the public endpoint.

### POST /api/auth/login — public
Request:
```json
{ "email": "worker@demo.hunarproof.ai", "password": "DemoPass123!" }
```
Response `200`:
```json
{ "token": "<bearer-token>", "user": { "id": 1, "email": "worker@demo.hunarproof.ai", "full_name": "Demo Worker", "role": "worker" } }
```

### GET /api/auth/me — any authenticated role
Response `200`: the current user object (same shape as `user` above).

Logout is client-side: the frontend discards the bearer token (no server logout endpoint).

## Worker

### GET /api/worker/profile — worker
Response `200`:
```json
{ "user_id": 1, "headline": "Solar PV installer", "years_experience": 6,
  "location": "Lahore", "languages": "en,ur-roman", "summary": "...", "trade_id": 1 }
```

### PUT /api/worker/profile — worker
Request: any subset of profile fields above. Response `200`: updated profile.

### GET /api/worker/dashboard — worker
Response `200`:
```json
{ "evidence_count": 5, "processed_count": 4, "mapping_count": 11,
  "criteria_covered": 8, "criteria_total": 20, "gap_count": 12,
  "recent_evidence": [ { "id": 5, "title": "Rooftop install, Model Town", "status": "processed" } ] }
```

## Evidence

### GET /api/evidence — worker (own items only)
Query: `?status=processed` optional. Response `200`: array of evidence items.

### POST /api/evidence — worker
JSON for text evidence, or `multipart/form-data` with a `file` part for uploads.
```json
{ "title": "Rooftop solar installation", "evidence_type": "text",
  "description": "I installed a 5kW rooftop system including inverter wiring and earthing..." }
```
Response `201`: created item with `id`, `status: "submitted"`, timestamps.

### GET /api/evidence/{id} — owner worker, assessor (via case), admin
Response `200`: item including latest extraction and mappings if processed.

### PUT /api/evidence/{id} — owner worker
Update `title` / `description`. Response `200`: updated item.
Editing a processed item resets it to `submitted` (re-processing required).

### DELETE /api/evidence/{id} — owner worker, admin
Response `200`: `{ "message": "Deleted" }`. Removes file, extractions, mappings.

### POST /api/evidence/{id}/process — owner worker
Runs extraction + mapping suggestions. Response `200`:
```json
{ "evidence_id": 5, "provider": "local", "language_detected": "mixed",
  "confidence": 0.72, "claims": [ { "type": "task", "text": "installed rooftop PV panels", "confidence": 0.8 } ],
  "mappings_created": 3, "ocr_status": "not_applicable", "stt_status": "not_applicable",
  "warnings": [] }
```
If OCR/STT would be needed but is not configured, `ocr_status`/`stt_status`
is `"unavailable"` and `warnings` explains that content was not read — the
system never fabricates extracted text.

### GET /api/evidence/{id}/download — owner worker, assessor (via case), admin
Returns the uploaded file as an attachment. `404` if the item has no file.

## Standards (demo data)

### GET /api/standards/trades — authenticated
Response `200`: `[{ "id": 1, "name": "Solar Energy", "slug": "solar-energy", "is_demo": true }]`

### GET /api/standards/qualifications — authenticated
Query: `?trade_id=1` optional.
```json
[{ "id": 1, "trade_id": 1, "title": "Solar PV Installation (Demo)", "level": "Provisional",
   "is_demo": true, "source": "HunarProof AI demo standards — not official NVQF" }]
```

### GET /api/standards/qualifications/{id} — authenticated
Response `200`: qualification with nested competency units and criteria:
```json
{ "id": 1, "title": "Solar PV Installation (Demo)", "is_demo": true,
  "competency_units": [ { "id": 1, "code": "DEMO-SOL-01", "title": "Install PV modules",
    "performance_criteria": [ { "id": 1, "code": "DEMO-SOL-01.1",
      "statement": "Mount and secure PV modules to specification" } ] } ] }
```

### GET /api/standards/competency-units — authenticated
Query: `?qualification_id=1`. Response `200`: array of units with criteria.

## Mappings

### GET /api/mappings — worker (own), assessor, admin
Query: `?evidence_id=5` or `?qualification_id=1` optional.
```json
[{ "id": 9, "evidence_id": 5, "performance_criterion_id": 1,
   "criterion_code": "DEMO-SOL-01.1", "strength": "shows", "confidence": 0.78,
   "rationale": "Matched claim 'mounted panels' to criterion keywords",
   "source": "ai_suggested" }]
```
`strength` is one of `shows` | `suggests` | `unverified`. Suggestions only.

### POST /api/mappings — worker
Manually claim a mapping: `{ "evidence_id": 5, "performance_criterion_id": 2 }`
→ `201` with `source: "worker_claimed"`, `strength: "unverified"`.

### DELETE /api/mappings/{id} — owner worker, admin
Response `200`: `{ "message": "Deleted" }`.

## Gap analysis

### GET /api/gap-analysis — worker
Query: `?qualification_id=1` (required).
```json
{ "qualification_id": 1, "criteria_total": 20, "criteria_covered": 8,
  "gaps": [ { "criterion_id": 7, "code": "DEMO-SOL-02.3",
              "statement": "Test insulation resistance and record results",
              "status": "no_evidence" } ],
  "weak": [ { "criterion_id": 3, "code": "DEMO-SOL-01.3", "status": "weak_evidence" } ] }
```

## Portfolio

### POST /api/portfolio/generate — worker
Request: `{ "qualification_id": 1, "format": "json" }`
Response `201`: `{ "id": 2, "format": "json", "created_at": "...", "summary": { "...": "..." } }`
The summary snapshots evidence, mappings (with strength labels), and gaps,
and carries the demo-standards disclaimer.

### GET /api/portfolio — worker
Response `200`: array of the worker's exports (metadata).

### GET /api/portfolio/{id} — owner worker, assessor (via case), admin
Response `200`: full export including `summary`.

### GET /api/portfolio/{id}/download — owner worker, assessor, admin
Returns the export file if one was generated.

## Assessor

### GET /api/assessor/cases — assessor, admin
Query: `?status=open` optional. Response `200`: array of cases with worker
name, qualification title, status, and evidence/mapping counts.

### GET /api/assessor/cases/{id} — assessor, admin
Response `200`: case detail with worker profile, evidence items, extractions,
mappings, and gap summary — everything needed for human review.

### POST /api/assessor/cases — assessor, admin
Request: `{ "worker_id": 1, "qualification_id": 1 }` → `201` case, `status: "open"`.

### PUT /api/assessor/cases/{id} — assessor, admin
Assign/update: `{ "assessor_id": 2, "status": "in_review" }` → `200` case.
Setting a final `decision` requires a review (below); the AI never sets it.

### POST /api/assessor/cases/{id}/reviews — assessor
```json
{ "competency_unit_id": 1, "outcome": "more_evidence_needed",
  "comments": "Mounting evidence is clear; earthing test records are missing." }
```
`outcome`: `confirmed` | `rejected` | `more_evidence_needed`. Response `201` review.

### GET /api/assessor/cases/{id}/reviews — assessor, admin, case worker
Response `200`: array of reviews in chronological order.

## Admin

### GET /api/admin/stats — admin
```json
{ "users": { "worker": 12, "assessor": 3, "admin": 1 },
  "evidence_items": 40, "mappings": 96, "cases": { "open": 2, "in_review": 1, "decided": 4 },
  "exports": 9 }
```

### GET /api/admin/users — admin
Query: `?role=worker` optional. Response `200`: users (no password hashes).

### PUT /api/admin/users/{id}/role — admin
Request: `{ "role": "assessor" }`. Response `200`: updated user.

### GET /api/admin/audit-logs — admin
Query: `?action=evidence.create&limit=50` optional.
```json
[{ "id": 101, "user_id": 1, "action": "evidence.create",
   "entity_type": "evidence_item", "entity_id": 5, "created_at": "..." }]
```

### GET /api/admin/config — admin
Response `200`: non-secret runtime configuration, e.g.
```json
{ "ai_provider": "deterministic", "ocr_configured": false, "stt_configured": false,
  "demo_mode": true, "max_upload_bytes": 10485760 }
```
Secrets (keys, password hashes) are never returned.

## Health

### GET /api/health — public
Response `200`: `{ "status": "ok" }`
