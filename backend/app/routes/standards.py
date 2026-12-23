from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Qualification, CompetencyUnit, PerformanceCriterion, Trade
from ..security import auth_required, current_user
from ..services.common import audit

bp = Blueprint("standards", __name__, url_prefix="/api/standards")

@bp.get("")
def list_standards():
    quals = Qualification.query.all()
    return jsonify(qualifications=[q.to_dict() for q in quals],
                   trades=[t.to_dict() for t in Trade.query.all()],
                   disclaimer="Demo standards data only (verification_status=demo). Not official NVQF/NAVTTC standards; no affiliation is claimed.")

@bp.get("/<int:qid>")
def get_qualification(qid):
    q = db.session.get(Qualification, qid)
    if not q: return jsonify(error="Qualification not found"), 404
    return jsonify(qualification=q.to_dict())

@bp.post("")
@auth_required(["admin"])
def create_standard():
    data = request.get_json(silent=True) or {}
    # Accept nested {qualification_id, unit:{code,title,description}, criterion:{...}}
    # or flat {qualification_id, unit_code, unit_title, criterion_code, criterion_description, required_evidence}
    unit_in = data.get("unit") or {}
    crit_in = data.get("criterion") or {}
    qid = data.get("qualification_id")
    qual = db.session.get(Qualification, qid) if qid else Qualification.query.first()
    if data.get("qualification"):
        qi = data["qualification"]
        qual = Qualification(title=qi.get("title","Untitled demo qualification"), level=qi.get("level","Provisional — unverified"),
                             verification_status=qi.get("verification_status","demo"), trade_id=qi.get("trade_id"))
        db.session.add(qual); db.session.flush()
    if not qual:
        return jsonify(error="Validation failed", message="qualification_id required (no qualification exists)"), 422
    code = unit_in.get("code") or data.get("unit_code")
    title = unit_in.get("title") or data.get("unit_title")
    unit = None
    if data.get("unit_id"):
        unit = db.session.get(CompetencyUnit, data["unit_id"])
    elif code:
        unit = CompetencyUnit.query.filter_by(qualification_id=qual.id, code=code).first()
        if not unit:
            if not title: return jsonify(error="Validation failed", message="unit title required"), 422
            unit = CompetencyUnit(qualification_id=qual.id, code=code, title=title, description=unit_in.get("description",""))
            db.session.add(unit); db.session.flush()
    criterion = None
    c_code = crit_in.get("code") or data.get("criterion_code")
    c_desc = crit_in.get("description") or data.get("criterion_description")
    if c_code or c_desc:
        if not unit: return jsonify(error="Validation failed", message="unit required to add a criterion"), 422
        if not c_code or not c_desc:
            return jsonify(error="Validation failed", message="criterion code and description required"), 422
        criterion = PerformanceCriterion(unit_id=unit.id, code=c_code, description=c_desc,
                                         required_evidence=crit_in.get("required_evidence") or data.get("required_evidence",""))
        db.session.add(criterion); db.session.flush()
    if not unit and not criterion:
        return jsonify(error="Validation failed", message="Provide a unit and/or criterion to create"), 422
    audit(current_user().id, "standards.create", "competency_unit", unit.id if unit else None, {"criterion_id": criterion.id if criterion else None})
    db.session.commit()
    return jsonify(qualification=qual.to_dict(), unit=unit.to_dict() if unit else None,
                   criterion=criterion.to_dict() if criterion else None), 201
