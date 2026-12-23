from collections import Counter
from flask import Blueprint, current_app, jsonify, request
from ..extensions import db
from ..models import User, EvidenceItem, CompetencyEvidenceMapping, AssessmentCase, AuditLog
from ..security import auth_required, current_user
from ..services.common import audit

bp = Blueprint("admin", __name__, url_prefix="/api/admin")

@bp.get("/stats")
@auth_required(["admin"])
def stats():
    return jsonify(
        users_by_role=dict(Counter(u.role for u in User.query.all())),
        evidence_by_status=dict(Counter(e.processing_status for e in EvidenceItem.query.all())),
        mappings_by_status=dict(Counter(m.status for m in CompetencyEvidenceMapping.query.all())),
        cases_by_status=dict(Counter(c.status for c in AssessmentCase.query.all())),
        recent_audit=[a.to_dict() for a in AuditLog.query.order_by(AuditLog.created_at.desc()).limit(10).all()],
    )

@bp.get("/users")
@auth_required(["admin"])
def users():
    return jsonify(users=[u.to_dict() for u in User.query.order_by(User.id).all()])

@bp.put("/users/<int:uid>/role")
@auth_required(["admin"])
def set_role(uid):
    role = (request.get_json(silent=True) or {}).get("role")
    if role not in ("worker","assessor","admin"):
        return jsonify(error="Validation failed", message="role must be worker, assessor or admin"), 422
    user = db.session.get(User, uid)
    if not user: return jsonify(error="User not found"), 404
    old = user.role; user.role = role
    audit(current_user().id, "admin.role_change", "user", uid, {"from": old, "to": role})
    db.session.commit()
    return jsonify(user=user.to_dict())

@bp.get("/audit-logs")
@auth_required(["admin"])
def audit_logs():
    limit = min(int(request.args.get("limit", 100)), 500)
    return jsonify(audit_logs=[a.to_dict() for a in AuditLog.query.order_by(AuditLog.created_at.desc()).limit(limit).all()])

@bp.get("/config")
@auth_required(["admin"])
def config_view():
    cfg = current_app.config
    return jsonify(config={
        "ai_provider": cfg.get("AI_PROVIDER"), "ai_api_key_configured": bool(cfg.get("AI_API_KEY")),
        "max_upload_mb": cfg["MAX_CONTENT_LENGTH"] // (1024*1024),
        "cors_origins": cfg.get("CORS_ORIGINS"), "database": "sqlite",
        "ocr": "optional pytesseract/tesseract if installed, else ocr_unavailable",
        "stt": "optional whisper if installed, else transcription_unavailable",
        "standards_verification_status": "demo",
    })
