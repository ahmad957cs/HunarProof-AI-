# Sample Data — HunarProof AI

All files in this folder are **synthetic**: invented for demonstration and
testing. They do not describe real people, real customers, or real projects,
and they contain no personal data.

| File | What it is | Try it as |
|---|---|---|
| `solar_experience_en.txt` | Worker's experience description in English | Text evidence |
| `solar_experience_roman_urdu.txt` | Same kind of description in Roman Urdu (Urdu in Latin script) | Text evidence — shows language detection |
| `project_record_sample.txt` | Structured record of one installation job | Project-record evidence |
| `demo_standards_note.md` | Explains the seeded demo standards | Reading only |

## How to use

1. Start the app (see `../docs/LOCAL_SETUP.md`) and log in as
   `worker@demo.hunarproof.ai` / `DemoPass123!`.
2. Create a new evidence item and paste the contents of a sample file as the
   description (or upload the `.txt` file).
3. Process the evidence and inspect the extracted claims, mapping
   suggestions (`shows` / `suggests` / `unverified`), and gap analysis.

## Honesty notes

- Sample text is written to exercise the extractor; real evidence is messier,
  and extraction quality on real text will vary. Confidence is not proof.
- The standards these samples map against are **demo standards** (see
  `demo_standards_note.md`) — not official NVQF standards. HunarProof AI has
  no NAVTTC/NVQF affiliation, and AI mapping never certifies anyone; a human
  assessor decides.
