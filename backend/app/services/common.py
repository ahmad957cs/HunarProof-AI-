from flask import jsonify
from pydantic import BaseModel, ValidationError
from ..extensions import db
from ..models import AuditLog, Qualification, WorkerProfile

def audit(user_id, action, entity="", entity_id=None, details=None):
    db.session.add(AuditLog(user_id=user_id, action=action, entity=entity, entity_id=entity_id, details=details or {}))

def validate(model: type[BaseModel], data):
    """Returns (obj, error_response)."""
    try:
        return model(**(data or {})), None
    except ValidationError as e:
        msgs = [f"{'.'.join(str(x) for x in err['loc'])}: {err['msg']}" for err in e.errors()]
        return None, (jsonify(error="Validation failed", message="; ".join(msgs), details=msgs), 422)

def get_or_create_worker_profile(user):
    p = user.worker_profile
    if not p:
        p = WorkerProfile(user_id=user.id)
        db.session.add(p); db.session.flush()
    return p

def criteria_for_worker(worker_id):
    from ..models import CompetencyUnit, PerformanceCriterion
    profile = WorkerProfile.query.filter_by(user_id=worker_id).first()
    q = Qualification.query
    if profile and profile.trade_id:
        scoped = q.filter_by(trade_id=profile.trade_id).all()
        quals = scoped or q.all()
    else:
        quals = q.all()
    criteria = []
    for qual in quals:
        for unit in qual.units:
            criteria.extend(unit.criteria)
    return quals, criteria

STATUS_RANK = {"not_enough_information": 0, "additional_evidence_required": 1, "potentially_relevant": 2,
               "partially_supported": 3, "awaiting_assessor_review": 4}

def gap_analysis(worker_id):
    from ..models import CompetencyEvidenceMapping, EvidenceItem
    quals, _ = criteria_for_worker(worker_id)
    evidence_ids = [e.id for e in EvidenceItem.query.filter_by(worker_id=worker_id).all()]
    mappings = CompetencyEvidenceMapping.query.filter(CompetencyEvidenceMapping.evidence_id.in_(evidence_ids)).all() if evidence_ids else []
    by_criterion = {}
    for m in mappings:
        by_criterion.setdefault(m.criterion_id, []).append(m)
    units_out, total, covered, partial = [], 0, 0, 0
    outstanding = []
    for qual in quals:
        for unit in qual.units:
            crit_out = []
            for c in unit.criteria:
                total += 1
                ms = by_criterion.get(c.id, [])
                best = max(ms, key=lambda m: STATUS_RANK.get(m.assessor_override_status or m.status, 0), default=None)
                best_status = (best.assessor_override_status or best.status) if best else "not_enough_information"
                if best_status in ("partially_supported", "awaiting_assessor_review"): covered += 1
                elif best_status in ("potentially_relevant", "additional_evidence_required"): partial += 1
                missing = best_status in ("not_enough_information", "additional_evidence_required")
                if missing: outstanding.append({**c.to_dict(), "unit_code": unit.code, "best_status": best_status})
                crit_out.append({"criterion": c.to_dict(), "evidence": [m.evidence_id for m in ms],
                                 "mappings": [m.to_dict() for m in ms], "best_status": best_status,
                                 "missing": missing,
                                 "explanation": best.explanation if best else "No processed evidence maps to this criterion yet.",
                                 "assessor_status": best.assessor_override_status if best else None})
            units_out.append({"unit": {"id": unit.id, "code": unit.code, "title": unit.title, "description": unit.description,
                                       "qualification_id": qual.id, "verification_status": qual.verification_status},
                              "criteria": crit_out})
    missing_n = total - covered - partial
    return {"worker_id": worker_id, "units": units_out,
            "summary": {"total_criteria": total, "covered": covered, "partial": partial, "missing": missing_n,
                        "coverage_percent": round(100 * covered / total) if total else 0},
            "outstanding": outstanding,
            "disclaimer": "Demo standards. AI mapping is advisory; it does not approve, certify, or prove competence."}
