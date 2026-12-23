from flask import Blueprint, jsonify, request
from ..models import CompetencyEvidenceMapping, EvidenceItem
from ..security import auth_required, current_user
from ..services.common import gap_analysis

bp = Blueprint("mappings", __name__, url_prefix="/api")

def _resolve_worker_id():
    user = current_user()
    if user.role == "worker":
        return user.id, None
    wid = request.args.get("worker_id")
    if not wid:
        return None, (jsonify(error="Validation failed", message="worker_id query parameter required for assessor/admin"), 422)
    return int(wid), None

@bp.get("/mappings")
@auth_required()
def mappings():
    wid, err = _resolve_worker_id()
    if err: return err
    ev_ids = [e.id for e in EvidenceItem.query.filter_by(worker_id=wid).all()]
    ms = CompetencyEvidenceMapping.query.filter(CompetencyEvidenceMapping.evidence_id.in_(ev_ids)).all() if ev_ids else []
    return jsonify(mappings=[m.to_dict() for m in ms], worker_id=wid)

@bp.get("/gap-analysis")
@auth_required()
def gap():
    wid, err = _resolve_worker_id()
    if err: return err
    return jsonify(gap_analysis(wid))
