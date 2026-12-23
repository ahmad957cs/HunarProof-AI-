from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import AssessmentCase, AssessorReview, CompetencyEvidenceMapping, EvidenceItem, User
from ..security import auth_required, current_user
from ..services.common import audit, gap_analysis

bp = Blueprint("assessor", __name__, url_prefix="/api/assessor")
ACTIONS = {"comment","request_evidence","quality_rating","override","decision","mark_review"}
OVERRIDE_STATUSES = {"potentially_relevant","partially_supported","additional_evidence_required","not_enough_information","awaiting_assessor_review"}

def _ensure_cases():
    worker_ids = [r[0] for r in db.session.query(EvidenceItem.worker_id).distinct().all()]
    for wid in worker_ids:
        if not AssessmentCase.query.filter_by(worker_id=wid).first():
            db.session.add(AssessmentCase(worker_id=wid, status="open"))
    db.session.commit()

@bp.get("/cases")
@auth_required(["assessor","admin"])
def cases():
    _ensure_cases()
    items = AssessmentCase.query.order_by(AssessmentCase.created_at.desc()).all()
    out = []
    for c in items:
        d = c.to_dict()
        d["evidence_count"] = EvidenceItem.query.filter_by(worker_id=c.worker_id).count()
        out.append(d)
    return jsonify(cases=out)

@bp.get("/cases/<int:cid>")
@auth_required(["assessor","admin"])
def case_detail(cid):
    case = db.session.get(AssessmentCase, cid)
    if not case: return jsonify(error="Case not found"), 404
    worker = db.session.get(User, case.worker_id)
    evidence = EvidenceItem.query.filter_by(worker_id=case.worker_id).all()
    return jsonify(case=case.to_dict(),
                   worker=worker.to_dict() if worker else None,
                   profile=worker.worker_profile.to_dict() if worker and worker.worker_profile else None,
                   evidence=[e.to_dict(deep=True) for e in evidence],
                   gap_analysis=gap_analysis(case.worker_id),
                   reviews=[r.to_dict() for r in case.reviews])

@bp.post("/cases/<int:cid>/reviews")
@auth_required(["assessor","admin"])
def create_review(cid):
    case = db.session.get(AssessmentCase, cid)
    if not case: return jsonify(error="Case not found"), 404
    data = request.get_json(silent=True) or {}
    action = data.get("action")
    if action not in ACTIONS:
        return jsonify(error="Validation failed", message=f"action must be one of {sorted(ACTIONS)}"), 422
    if action == "decision" and current_user().role != "assessor":
        return jsonify(error="Only an assessor can record a decision"), 403
    if action == "decision" and not data.get("decision"):
        return jsonify(error="Validation failed", message="decision is required for action=decision"), 422
    if data.get("quality_rating") is not None and not (1 <= int(data["quality_rating"]) <= 5):
        return jsonify(error="Validation failed", message="quality_rating must be 1-5"), 422
    if action == "override":
        if not data.get("mapping_id") or data.get("override_status") not in OVERRIDE_STATUSES:
            return jsonify(error="Validation failed", message="override requires mapping_id and a valid override_status"), 422
    # Assign assessor on first review
    if case.assessor_id is None and current_user().role == "assessor":
        case.assessor_id = current_user().id
    review = AssessorReview(case_id=case.id, assessor_id=current_user().id, evidence_id=data.get("evidence_id"),
                            mapping_id=data.get("mapping_id"), action=action, comment=data.get("comment",""),
                            quality_rating=data.get("quality_rating"))
    db.session.add(review)
    if action == "request_evidence":
        case.status = "additional_evidence_requested"
    elif action == "decision":
        case.status = "decided"; case.decision = data["decision"]
        case.decision_by = current_user().id; case.decision_at = datetime.now(timezone.utc)
    elif case.status == "open":
        case.status = "in_review"
    if action == "override":
        mapping = db.session.get(CompetencyEvidenceMapping, data["mapping_id"])
        if not mapping:
            db.session.rollback(); return jsonify(error="Mapping not found"), 404
        mapping.assessor_override_status = data["override_status"]
        mapping.reviewed_by = current_user().id
    audit(current_user().id, f"assessor.{action}", "assessment_case", case.id,
          {"comment": data.get("comment",""), "decision": data.get("decision"), "override_status": data.get("override_status")})
    db.session.commit()
    return jsonify(review=review.to_dict(), case=case.to_dict()), 201
