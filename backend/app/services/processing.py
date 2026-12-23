from ..extensions import db
from ..models import EvidenceExtraction, CompetencyEvidenceMapping
from ..ai import get_provider
from .common import criteria_for_worker

def process_evidence(evidence):
    provider = get_provider()
    evidence.processing_status = "processing"; db.session.flush()
    result = provider.extract(evidence.file_path, evidence.mime_type, evidence.description or "")
    # Replace prior extraction/mappings
    EvidenceExtraction.query.filter_by(evidence_id=evidence.id).delete()
    CompetencyEvidenceMapping.query.filter_by(evidence_id=evidence.id).delete()
    db.session.flush()
    unavailable = result["source_label"].startswith(("ocr_unavailable", "transcription_unavailable")) and not result["text"]
    failed = result["source_label"].startswith("extraction_failed") and not result["text"]
    extraction = EvidenceExtraction(
        evidence_id=evidence.id, extracted_text=result["text"], language=result["language"],
        activities=result["activities"], tools=result["tools"], tasks=result["tasks"],
        structured={"source_label": result["source_label"], "provider": result["provider"],
                    "provider_note": result["provider_note"],
                    "shows": result["shows"], "suggests": result["suggests"], "unverified": result["unverified"]},
        confidence=0.6 if result["text"] and result["source_label"] in ("pdf_text","docx_text","plain_text","ocr","transcription") else (0.3 if result["text"] else 0.0),
        shows=result["shows"], suggests=result["suggests"], unverified=result["unverified"], error=result["error"])
    db.session.add(extraction)
    evidence.language = result["language"]
    evidence.processing_status = "unavailable" if unavailable else ("failed" if failed else "completed")
    mappings = []
    _, criteria = criteria_for_worker(evidence.worker_id)
    for criterion in criteria:
        r = provider.map_criterion(result["text"], criterion)
        m = CompetencyEvidenceMapping(evidence_id=evidence.id, criterion_id=criterion.id, status=r["status"],
            explanation=r["explanation"], supporting_extract=r["supporting_extract"], confidence=r["confidence"],
            limitations=r["limitations"])
        db.session.add(m); mappings.append(m)
    db.session.flush()
    return extraction, mappings
