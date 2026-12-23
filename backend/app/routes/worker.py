from collections import Counter
from flask import Blueprint, jsonify, request
from pydantic import BaseModel, field_validator
from typing import Optional, Any
from ..extensions import db
from ..models import EvidenceItem, AuditLog, PortfolioExport, Trade
from ..security import auth_required, current_user
from ..services.common import audit, validate, get_or_create_worker_profile, gap_analysis

bp = Blueprint("worker", __name__, url_prefix="/api/worker")

class ProfileIn(BaseModel):
    phone: Optional[str] = None
    preferred_language: Optional[str] = None
    location: Optional[str] = None
    trade_id: Optional[int] = None
    years_experience: Optional[float] = None
    employment_history: Optional[Any] = None
    training_history: Optional[Any] = None
    practical_skills: Optional[Any] = None
    certificates: Optional[Any] = None
    @field_validator("years_experience")
    @classmethod
    def years_ok(cls, v):
        if v is not None and not (0 <= v <= 70): raise ValueError("years_experience must be between 0 and 70")
        return v

@bp.get("/profile")
@auth_required(["worker"])
def get_profile():
    p = get_or_create_worker_profile(current_user()); db.session.commit()
    return jsonify(profile=p.to_dict(), user=current_user().to_dict())

@bp.put("/profile")
@auth_required(["worker"])
def put_profile():
    data, err = validate(ProfileIn, request.get_json(silent=True))
    if err: return err
    p = get_or_create_worker_profile(current_user())
    updates = data.model_dump(exclude_unset=True)
    if updates.get("trade_id") is not None and not db.session.get(Trade, updates["trade_id"]):
        return jsonify(error="Validation failed", message="trade_id does not exist"), 422
    for k, v in updates.items():
        setattr(p, k, v)
    audit(current_user().id, "worker.profile_update", "worker_profile", p.id, {"fields": list(updates)})
    db.session.commit()
    return jsonify(profile=p.to_dict())

@bp.get("/dashboard")
@auth_required(["worker"])
def dashboard():
    user = current_user()
    p = get_or_create_worker_profile(user); db.session.commit()
    evidence = EvidenceItem.query.filter_by(worker_id=user.id).order_by(EvidenceItem.created_at.desc()).all()
    gap = gap_analysis(user.id)
    audits = AuditLog.query.filter_by(user_id=user.id).order_by(AuditLog.created_at.desc()).limit(10).all()
    portfolio = PortfolioExport.query.filter_by(worker_id=user.id).order_by(PortfolioExport.generated_at.desc()).first()
    return jsonify(
        profile_completion=p.profile_completion,
        trade=p.trade.to_dict() if p.trade else None,
        years_experience=p.years_experience,
        evidence_count=len(evidence),
        evidence_by_status=dict(Counter(e.processing_status for e in evidence)),
        competency_coverage=gap["summary"],
        outstanding=gap["outstanding"],
        portfolio_status={"generated": portfolio is not None, "latest": portfolio.to_dict() if portfolio else None},
        recent_activity=[a.to_dict() for a in audits],
        recent_evidence=[e.to_dict() for e in evidence[:5]],
    )
