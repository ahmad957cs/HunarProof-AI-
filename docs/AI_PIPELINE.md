# AI Pipeline — HunarProof AI

The pipeline turns worker evidence into *structured, reviewable suggestions*.
It never certifies competence and never makes an assessment decision — a human
assessor does. Not affiliated with NAVTTC/NVQF; demo standards are not official.

## Principles

1. **Confidence is not proof.** A confidence score is a heuristic signal about
   how strongly the text matches a claim/criterion pattern. It says nothing
   about whether the underlying work really happened or was done well.
2. **Three strength labels.** Every mapping is labelled:
   - `shows` — evidence text directly describes performing the criterion;
   - `suggests` — related activity is described but the criterion is not
     directly evidenced;
   - `unverified` — claimed or weakly matched; needs human verification.
3. **Transparent unavailability.** If OCR or speech-to-text is not configured,
   the pipeline says so (`ocr_status`/`stt_status: "unavailable"` plus a
   warning) and extracts nothing from that content. It never invents text.
4. **Deterministic by default.** The local fallback is rule/keyword-based and
   reproducible: same input → same output, offline, no API key, no cost.
5. **Human decides.** Pipeline output feeds gap analysis, portfolios, and the
   assessor's review screen. Only an assessor review can confirm/reject.

## Provider abstraction

```
Evidence item
   │
   ▼
┌──────────────────────────────┐
│ Pipeline orchestrator        │
│  1. obtain text              │── text description as-is
│                              │── file: OCR if configured, else "unavailable"
│                              │── audio: STT if configured, else "unavailable"
│  2. detect language          │   en | ur-roman | mixed | unknown
│  3. extract claims           │──► provider interface
│  4. suggest mappings         │──► provider interface
│  5. persist + audit          │
└──────────────────────────────┘
        │                │
        ▼                ▼
  LocalProvider    ExternalProvider (optional)
  (default,        (only when AI_PROVIDER /
   deterministic)   AI_API_KEY configured)
```

Both providers implement the same interface and return the same structured
schema, so storage, API responses, and UI do not change when switching.
Selection is via `AI_PROVIDER` (`deterministic` by default) and `AI_API_KEY` /
`AI_MODEL` for external providers. Keys live only in `.env`, never in code
or the database.

## Stages

### 1. Text acquisition
- `text` / `project_record` evidence: the worker's description is used directly.
- `image` / scanned `file`: OCR if `OCR_PROVIDER` is configured; otherwise
  `ocr_status: "unavailable"` and a warning is stored.
- `audio`: STT if `STT_PROVIDER` is configured; otherwise
  `stt_status: "unavailable"` and a warning is stored.

### 2. Language detection
Heuristic detection for English, Roman Urdu (Urdu written in Latin script,
common in Pakistan), mixed, or unknown — based on characteristic vocabulary
and patterns. The detected language is stored and shown to reviewers so they
can judge the extraction in context.

### 3. Claim extraction
Claims are typed spans the worker asserts about their work:
`task`, `tool`, `material`, `safety_practice`, `outcome`, `context`.
Each claim carries its own heuristic confidence.

### 4. Mapping suggestion
Claims are matched against `performance_criteria` (statements + keywords).
Each suggestion records criterion, strength label, confidence, and a
human-readable rationale (which claim/terms matched), so an assessor can
accept or reject it quickly and see *why* it was suggested.

### 5. Persistence
Results are stored in `evidence_extractions` (one row per run) and
`competency_evidence_mappings` (`source: "ai_suggested"`). Re-processing
replaces prior AI suggestions for that item and is idempotent for identical
input under the local provider.

## Structured extraction schema (example)

```json
{
  "provider": "local",
  "language_detected": "mixed",
  "confidence": 0.72,
  "claims": [
    { "type": "task",            "text": "installed 5kW rooftop PV system", "confidence": 0.85 },
    { "type": "task",            "text": "wired inverter and distribution board", "confidence": 0.78 },
    { "type": "safety_practice", "text": "used harness and insulated gloves", "confidence": 0.70 },
    { "type": "tool",            "text": "multimeter", "confidence": 0.65 },
    { "type": "outcome",         "text": "system generating for household load", "confidence": 0.60 }
  ],
  "mappings": [
    { "criterion_code": "DEMO-SOL-01.1", "strength": "shows",
      "confidence": 0.78, "rationale": "Claim 'installed rooftop PV' matches criterion keywords: install, rooftop, PV" },
    { "criterion_code": "DEMO-SOL-03.2", "strength": "suggests",
      "confidence": 0.52, "rationale": "Safety claim present but no explicit risk-assessment record" }
  ],
  "ocr_status": "not_applicable",
  "stt_status": "not_applicable",
  "warnings": []
}
```

Criterion codes above are demo codes (`DEMO-` prefix), not official NVQF codes.

## Optional OCR / STT behaviour

| Situation | Behaviour |
|---|---|
| OCR/STT not configured | Status `unavailable`, warning stored, no text fabricated, text description (if any) still processed |
| Configured and succeeds | Extracted text stored in `extracted_text`, status `completed`, then normal extraction |
| Configured and fails | Status `failed`, warning stored, evidence item not silently marked fully processed |

## Limitations (stated honestly)

- The local extractor is keyword/rule-based: it can miss synonyms, negation
  ("I did **not** do the wiring"), sarcasm, and multi-step reasoning, and it
  can over-match generic words. Roman Urdu coverage is heuristic.
- Confidence scores are uncalibrated heuristics for triage, not probabilities.
- The pipeline cannot verify identity, authorship, or that described work
  actually happened. Authenticity checks are an institutional process.
- External providers, if enabled, inherit that provider's quality, cost, and
  data-handling terms; evidence text would leave the local machine. Review
  [SECURITY_AND_PRIVACY.md](SECURITY_AND_PRIVACY.md) before enabling one.

## Status separation

- **Implemented:** provider abstraction, deterministic local extraction/mapping,
  language detection, strength labels, rationale, transparent OCR/STT status.
- **Demo-only:** criteria/keywords it matches against (demo standards).
- **Optional integration:** external AI provider, OCR, STT.
- **Known limitations:** as above.
- **Requires institutional validation:** any real assessment use.
