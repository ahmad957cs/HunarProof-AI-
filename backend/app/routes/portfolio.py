import secrets
from pathlib import Path
from flask import Blueprint, current_app, jsonify, send_file
from ..extensions import db
from ..models import EvidenceItem, PortfolioExport
from ..security import auth_required, current_user
from ..services.common import audit, get_or_create_worker_profile
from ..services.portfolio_pdf import generate_portfolio_pdf

bp = Blueprint("portfolio", __name__, url_prefix="/api/portfolio")

@bp.post("/generate")
@auth_required(["worker"])
def generate():
    user = current_user()
    profile = get_or_create_worker_profile(user)
    evidence = EvidenceItem.query.filter_by(worker_id=user.id).order_by(EvidenceItem.created_at).all()
    folder = Path(current_app.config["PORTFOLIO_FOLDER"]); folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"portfolio-{user.id}-{secrets.token_hex(6)}.pdf"
    summary = generate_portfolio_pdf(user, profile, evidence, path)
    export = PortfolioExport(worker_id=user.id, file_path=str(path), summary=summary)
    db.session.add(export); db.session.flush()
    audit(user.id, "portfolio.generate", "portfolio_export", export.id, {})
    db.session.commit()
    return jsonify(portfolio=export.to_dict(), download_url=f"/api/portfolio/{export.id}/download"), 201

@bp.get("")
@auth_required()
def list_portfolios():
    user = current_user()
    q = PortfolioExport.query
    if user.role == "worker": q = q.filter_by(worker_id=user.id)
    items = q.order_by(PortfolioExport.generated_at.desc()).all()
    return jsonify(portfolios=[p.to_dict() for p in items])

@bp.get("/<int:pid>/download")
@auth_required()
def download(pid):
    p = db.session.get(PortfolioExport, pid)
    if not p: return jsonify(error="Portfolio not found"), 404
    if not (current_user().role in ("assessor","admin") or p.worker_id == current_user().id):
        return jsonify(error="Forbidden"), 403
    if not Path(p.file_path).exists(): return jsonify(error="File not found on server"), 404
    return send_file(p.file_path, as_attachment=True, download_name=f"hunarproof-portfolio-{pid}.pdf", mimetype="application/pdf")
