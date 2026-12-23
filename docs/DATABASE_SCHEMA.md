# Database Schema — HunarProof AI

SQLite for local/demo use, accessed via SQLAlchemy models. 15 tables.
All tables have an integer primary key `id` unless noted, plus `created_at`
(and `updated_at` where the row is mutable). Timestamps are UTC.

> Demo rows (seeded trades, qualifications, units, criteria) are demonstration
> data, not official NVQF standards. Qualification titles/levels are provisional.

## Entity relationship diagram

```mermaid
erDiagram
    users ||--o| worker_profiles : has
    users ||--o| assessor_profiles : has
    users ||--o{ evidence_items : owns
    users ||--o{ portfolio_exports : creates
    users ||--o{ audit_logs : acts
    trades ||--o{ qualifications : contains
    qualifications ||--o{ competency_units : contains
    competency_units ||--o{ performance_criteria : contains
    standards_sources ||--o{ qualifications : sources
    evidence_items ||--o{ evidence_extractions : processed_into
    evidence_items ||--o{ competency_evidence_mappings : mapped_by
    performance_criteria ||--o{ competency_evidence_mappings : targeted_by
    competency_units ||--o{ competency_evidence_mappings : grouped_by
    users ||--o{ assessment_cases : "worker in"
    users ||--o{ assessment_cases : "assessor in"
    qualifications ||--o{ assessment_cases : assessed_against
    assessment_cases ||--o{ assessor_reviews : receives
    users ||--o{ assessor_reviews : writes
```

## Tables

### 1. `users`
Accounts for all roles.
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| email | string, unique | Login identifier |
| password_hash | string | Salted hash; never plaintext |
| full_name | string | |
| role | enum | `worker` \| `assessor` \| `admin` |
| is_active | bool | Admin can deactivate |
| created_at / updated_at | datetime | |

### 2. `worker_profiles`
One-to-one with `users` (role = worker).
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| user_id | FK → users.id, unique | |
| trade_id | FK → trades.id, nullable | Primary trade |
| headline | string | e.g. "Solar PV installer" |
| years_experience | int, nullable | Self-reported |
| location | string, nullable | City/region, self-reported |
| languages | string | e.g. `en,ur-roman` |
| summary | text, nullable | Self-description |
| created_at / updated_at | datetime | |

### 3. `assessor_profiles`
One-to-one with `users` (role = assessor).
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| user_id | FK → users.id, unique | |
| organisation | string, nullable | Self-reported; not verified |
| specialisation | string, nullable | e.g. trade area |
| bio | text, nullable | |
| created_at / updated_at | datetime | |

### 4. `trades`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| name | string, unique | e.g. "Solar Energy" (demo) |
| slug | string, unique | |
| description | text, nullable | |
| is_demo | bool | True for seeded demo data |

### 5. `qualifications`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| trade_id | FK → trades.id | |
| standards_source_id | FK → standards_sources.id, nullable | Provenance |
| title | string | **Provisional** title; not an official NVQF title claim |
| level | string, nullable | **Provisional** level label |
| description | text, nullable | |
| is_demo | bool | True for seeded demo data |

### 6. `competency_units`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| qualification_id | FK → qualifications.id | |
| code | string | e.g. `DEMO-SOL-01` (demo codes are prefixed) |
| title | string | |
| description | text, nullable | |
| sort_order | int | Display order |

### 7. `performance_criteria`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| competency_unit_id | FK → competency_units.id | |
| code | string | e.g. `DEMO-SOL-01.1` |
| statement | text | "The worker can …" style statement |
| keywords | text | Comma-separated terms used by local mapping |
| sort_order | int | |

### 8. `standards_sources`
Provenance for standards data — makes demo vs official explicit in the data.
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| name | string | e.g. "HunarProof AI demo standards" |
| source_type | enum | `demo` \| `institutional` \| `public_reference` |
| is_demo | bool | |
| notes | text, nullable | Must state demo data is not official NVQF |
| created_at | datetime | |

### 9. `evidence_items`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| worker_id | FK → users.id | Owner |
| title | string | |
| evidence_type | enum | `text` \| `project_record` \| `file` \| `image` \| `audio` |
| description | text, nullable | Worker's own words (EN / Roman Urdu / mixed) |
| file_path | string, nullable | Server-side stored path (never client-supplied) |
| original_filename | string, nullable | |
| mime_type / file_size | string / int, nullable | |
| status | enum | `draft` \| `submitted` \| `processed` \| `failed` |
| created_at / updated_at | datetime | |

### 10. `evidence_extractions`
One row per processing run of an evidence item.
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| evidence_item_id | FK → evidence_items.id | |
| provider | string | `local` or configured external provider name |
| language_detected | string | `en` \| `ur-roman` \| `mixed` \| `unknown` |
| extracted_text | text, nullable | Text used for extraction (incl. OCR/STT output if available) |
| claims | JSON | Structured claims (see AI_PIPELINE.md schema) |
| confidence | float 0–1 | Heuristic; **not** probability of truth |
| ocr_status / stt_status | enum | `not_applicable` \| `unavailable` \| `completed` \| `failed` |
| warnings | JSON | e.g. "OCR unavailable — image text not read" |
| created_at | datetime | |

### 11. `competency_evidence_mappings`
Suggested links from evidence to criteria. Suggestions only.
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| evidence_item_id | FK → evidence_items.id | |
| competency_unit_id | FK → competency_units.id | |
| performance_criterion_id | FK → performance_criteria.id | |
| strength | enum | `shows` \| `suggests` \| `unverified` |
| confidence | float 0–1 | Heuristic |
| rationale | text | Why the suggestion was made (matched terms/claims) |
| source | enum | `ai_suggested` \| `worker_claimed` \| `assessor_confirmed` \| `assessor_rejected` |
| created_at / updated_at | datetime | |

### 12. `assessment_cases`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| worker_id | FK → users.id | |
| assessor_id | FK → users.id, nullable | Assigned assessor |
| qualification_id | FK → qualifications.id | Assessed against (demo in seed) |
| status | enum | `open` \| `in_review` \| `decided` \| `closed` |
| decision | enum, nullable | `competent` \| `not_yet_competent` \| `more_evidence_needed` — set only by a human assessor |
| created_at / updated_at | datetime | |

### 13. `assessor_reviews`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| assessment_case_id | FK → assessment_cases.id | |
| assessor_id | FK → users.id | |
| competency_unit_id | FK → competency_units.id, nullable | Unit-level review, or null for overall |
| outcome | enum | `confirmed` \| `rejected` \| `more_evidence_needed` |
| comments | text | Assessor's reasoning |
| created_at | datetime | |

### 14. `portfolio_exports`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| worker_id | FK → users.id | |
| qualification_id | FK → qualifications.id, nullable | |
| format | enum | `json` \| `html` \| `pdf` (as implemented) |
| file_path | string, nullable | If a file is generated |
| summary | JSON | Snapshot: evidence, mappings, gaps at export time |
| created_at | datetime | |

### 15. `audit_logs`
| Field | Type | Notes |
|---|---|---|
| id | int PK | |
| user_id | FK → users.id, nullable | Actor (null for system/anonymous events) |
| action | string | e.g. `auth.login`, `evidence.create`, `review.create` |
| entity_type / entity_id | string / int, nullable | Target |
| details | JSON, nullable | Non-sensitive context only |
| ip_address | string, nullable | |
| created_at | datetime | |

## Relationships summary

- `users` 1—0..1 `worker_profiles`; 1—0..1 `assessor_profiles`
- `trades` 1—* `qualifications` 1—* `competency_units` 1—* `performance_criteria`
- `standards_sources` 1—* `qualifications` (provenance)
- `users`(worker) 1—* `evidence_items` 1—* `evidence_extractions`
- `evidence_items` *—* `performance_criteria` via `competency_evidence_mappings`
- `assessment_cases` links worker + assessor + qualification; 1—* `assessor_reviews`
- `users` 1—* `portfolio_exports`, 1—* `audit_logs`

## Integrity rules

- Deleting a worker cascades to their profiles/evidence (or is blocked while an
  open case exists — implementation choice, must be consistent and tested).
- Mappings are unique per (`evidence_item_id`, `performance_criterion_id`, `source`)
  to make re-processing idempotent.
- `decision` on a case can only be set through an assessor review action,
  never by the AI pipeline.
